-- Role checks: callers may only ask about their own roles
CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
 RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
  SELECT (auth.uid() IS NULL OR _user_id = auth.uid())
    AND EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role)
$function$;

CREATE OR REPLACE FUNCTION public.has_any_role(_user_id uuid, _roles public.app_role[])
 RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
  SELECT (auth.uid() IS NULL OR _user_id = auth.uid())
    AND EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = ANY(_roles))
$function$;

REVOKE EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.has_any_role(uuid, public.app_role[]) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.has_any_role(uuid, public.app_role[]) TO authenticated, service_role;

-- Expiry alert settings: staff roles only
DROP POLICY IF EXISTS "Signed-in users read alert config" ON public.alert_config;
CREATE POLICY "Staff roles read alert config" ON public.alert_config FOR SELECT TO authenticated
  USING (public.has_any_role(auth.uid(), ARRAY['STAFF','PROD_STAFF','ADMIN']::public.app_role[]));

-- Ideas: public list goes through list_ideas(); raw rows only for author and staff
DROP POLICY IF EXISTS "Anyone reads ideas" ON public.ideas;
CREATE POLICY "Authors read own ideas" ON public.ideas FOR SELECT TO authenticated USING (author_id = auth.uid());
CREATE POLICY "Staff read ideas" ON public.ideas FOR SELECT TO authenticated
  USING (public.has_any_role(auth.uid(), ARRAY['STAFF','ADMIN']::public.app_role[]));

-- Orders: GCash is a mock, so it is never recorded as Paid without staff confirmation
CREATE OR REPLACE FUNCTION public.create_order(p_items jsonb, p_type public.order_type DEFAULT 'REGULAR'::public.order_type, p_payment_method text DEFAULT 'Cash'::text, p_voucher_code text DEFAULT NULL::text)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE v_uid uuid := auth.uid(); v_name text; v_code text; v_item record; v_p public.products; v_count int := 0; v_ids bigint[] := '{}';
  v_method text := COALESCE(NULLIF(trim(p_payment_method), ''), 'Cash'); v_pay_status text := 'Pending';
  v_vcode text := NULLIF(upper(trim(COALESCE(p_voucher_code, ''))), ''); v_pct int := 0; v_disc numeric(12,2);
BEGIN
  PERFORM public._require(ARRAY['CUSTOMER']::public.app_role[]);
  IF v_method NOT IN ('Cash', 'GCash') THEN RAISE EXCEPTION 'Choose Cash on Pickup or GCash'; END IF;
  -- No real payment gateway is connected: every order stays Pending until staff confirm payment at pickup.
  IF v_vcode IS NOT NULL THEN
    SELECT discount_percentage INTO v_pct FROM public.vouchers WHERE code = v_vcode AND is_active;
    IF NOT FOUND THEN RAISE EXCEPTION 'This promo code is not valid or is no longer active'; END IF;
  END IF;
  IF p_items IS NULL OR jsonb_typeof(p_items) <> 'array' OR jsonb_array_length(p_items) = 0 OR jsonb_array_length(p_items) > 30 THEN
    RAISE EXCEPTION 'Add 1 to 30 items to your order';
  END IF;
  IF EXISTS (SELECT 1 FROM jsonb_array_elements(p_items) e
             WHERE jsonb_typeof(e->'quantity') <> 'number' OR jsonb_typeof(e->'productId') <> 'number'
                OR (e->>'quantity')::numeric <> floor((e->>'quantity')::numeric)
                OR (e->>'quantity')::numeric < 1 OR (e->>'quantity')::numeric > 1000) THEN
    RAISE EXCEPTION 'Quantity must be a whole number from 1 to 1000';
  END IF;
  SELECT name INTO v_name FROM public.profiles WHERE id = v_uid;
  LOOP
    v_code := 'ORD-' || upper(substr(md5(random()::text || clock_timestamp()::text), 1, 6));
    EXIT WHEN NOT EXISTS (SELECT 1 FROM public.orders WHERE code = v_code);
  END LOOP;
  FOR v_item IN
    SELECT (e->>'productId')::bigint AS pid, sum((e->>'quantity')::int)::int AS qty
    FROM jsonb_array_elements(p_items) e GROUP BY 1 ORDER BY 1
  LOOP
    SELECT * INTO v_p FROM public.products WHERE id = v_item.pid FOR UPDATE;
    IF NOT FOUND THEN RAISE EXCEPTION 'A product in your order no longer exists'; END IF;
    IF p_type = 'REGULAR' THEN
      IF v_p.status <> 'MARKET_READY' THEN RAISE EXCEPTION '% is not market-ready yet. Please pre-order it.', v_p.name; END IF;
      IF v_p.stock < v_item.qty THEN RAISE EXCEPTION 'Only % left of %. Reduce the quantity or pre-order.', v_p.stock, v_p.name; END IF;
      UPDATE public.products SET stock = stock - v_item.qty WHERE id = v_p.id;
    END IF;
    v_disc := round(v_p.price * v_item.qty * v_pct / 100.0, 2);
    INSERT INTO public.orders(customer_id, customer_name, product_id, quantity, type, code, payment_method, payment_status, voucher_code, discount_amount)
    VALUES (v_uid, COALESCE(v_name, ''), v_p.id, v_item.qty, p_type, v_code, v_method, v_pay_status, CASE WHEN v_pct > 0 THEN v_vcode END, v_disc);
    v_count := v_count + 1;
    v_ids := v_ids || v_p.id;
  END LOOP;
  PERFORM public._notify(ARRAY['STAFF','ADMIN']::public.app_role[], '{}', 'NEW_ORDER', 'New order',
    format('%s placed %s (%s) with %s item(s), paying by %s.', v_name, CASE WHEN p_type = 'PRE_ORDER' THEN 'a pre-order' ELSE 'an order' END, v_code, v_count, CASE WHEN v_method = 'GCash' THEN 'GCash (check payment at pickup)' ELSE 'cash on pickup' END), '/staff/orders', NULL);
  IF p_type = 'PRE_ORDER' THEN
    PERFORM public._notify(ARRAY['PROD_STAFF']::public.app_role[], '{}', 'NEW_ORDER', 'New pre-order', format('%s pre-ordered (%s). Check the planner.', v_name, v_code), '/prod/planner', NULL);
  ELSE
    PERFORM public._check_low_stock(v_ids);
  END IF;
  PERFORM public._log('ORDER_PLACED', format('%s (%s item(s), %s, %s%s)', v_code, v_count, CASE WHEN p_type = 'PRE_ORDER' THEN 'pre-order' ELSE 'regular' END, v_method, CASE WHEN v_pct > 0 THEN format(', promo %s', v_vcode) ELSE '' END));
  RETURN v_code;
END $function$;