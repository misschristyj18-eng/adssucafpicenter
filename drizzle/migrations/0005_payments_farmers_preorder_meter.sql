ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS payment_method text NOT NULL DEFAULT 'Cash';
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS payment_status text NOT NULL DEFAULT 'Pending';
ALTER TABLE public.orders ADD CONSTRAINT orders_payment_method_check CHECK (payment_method IN ('Cash', 'GCash'));
ALTER TABLE public.orders ADD CONSTRAINT orders_payment_status_check CHECK (payment_status IN ('Pending', 'Paid'));
UPDATE public.orders SET payment_status = 'Paid' WHERE status = 'COMPLETED';

ALTER TABLE public.products ADD COLUMN IF NOT EXISTS farmer_source text;
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS preorder_goal integer NOT NULL DEFAULT 100;
ALTER TABLE public.products ADD CONSTRAINT products_preorder_goal_check CHECK (preorder_goal BETWEEN 1 AND 100000);
UPDATE public.products SET farmer_source = source_location WHERE farmer_source IS NULL AND source_location IS NOT NULL;

-- Public pre-order counts (packs reserved and not yet claimed) for the pre-order meter
CREATE OR REPLACE FUNCTION public.preorder_counts()
RETURNS TABLE(product_id bigint, qty bigint) LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT o.product_id, COALESCE(sum(o.quantity), 0)::bigint FROM public.orders o
  WHERE o.type = 'PRE_ORDER' AND o.status <> 'COMPLETED' GROUP BY o.product_id
$$;
GRANT EXECUTE ON FUNCTION public.preorder_counts() TO anon, authenticated;

DROP FUNCTION IF EXISTS public.create_order(jsonb, public.order_type);
CREATE FUNCTION public.create_order(p_items jsonb, p_type public.order_type DEFAULT 'REGULAR', p_payment_method text DEFAULT 'Cash')
RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_uid uuid := auth.uid(); v_name text; v_code text; v_item record; v_p public.products; v_count int := 0; v_ids bigint[] := '{}';
  v_method text := COALESCE(NULLIF(trim(p_payment_method), ''), 'Cash'); v_pay_status text;
BEGIN
  PERFORM public._require(ARRAY['CUSTOMER']::public.app_role[]);
  IF v_method NOT IN ('Cash', 'GCash') THEN RAISE EXCEPTION 'Choose Cash on Pickup or GCash'; END IF;
  -- GCash is a prototype (mock) payment: it is recorded as paid right away. Cash is paid at pickup.
  v_pay_status := CASE WHEN v_method = 'GCash' THEN 'Paid' ELSE 'Pending' END;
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
    INSERT INTO public.orders(customer_id, customer_name, product_id, quantity, type, code, payment_method, payment_status)
    VALUES (v_uid, COALESCE(v_name, ''), v_p.id, v_item.qty, p_type, v_code, v_method, v_pay_status);
    v_count := v_count + 1;
    v_ids := v_ids || v_p.id;
  END LOOP;
  PERFORM public._notify(ARRAY['STAFF','ADMIN']::public.app_role[], '{}', 'NEW_ORDER', 'New order',
    format('%s placed %s (%s) with %s item(s), paying by %s.', v_name, CASE WHEN p_type = 'PRE_ORDER' THEN 'a pre-order' ELSE 'an order' END, v_code, v_count, CASE WHEN v_method = 'GCash' THEN 'GCash' ELSE 'cash on pickup' END), '/staff/orders', NULL);
  IF p_type = 'PRE_ORDER' THEN
    PERFORM public._notify(ARRAY['PROD_STAFF']::public.app_role[], '{}', 'NEW_ORDER', 'New pre-order', format('%s pre-ordered (%s). Check the planner.', v_name, v_code), '/prod/planner', NULL);
  ELSE
    PERFORM public._check_low_stock(v_ids);
  END IF;
  PERFORM public._log('ORDER_PLACED', format('%s item(s), %s, %s', jsonb_array_length(p_items), p_type, v_method));
  RETURN v_code;
END $$;
GRANT EXECUTE ON FUNCTION public.create_order(jsonb, public.order_type, text) TO authenticated;

CREATE OR REPLACE FUNCTION public.complete_by_code(p_code text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_code text := upper(left(trim(p_code), 20)); v_customer uuid;
BEGIN
  PERFORM public._require(ARRAY['STAFF']::public.app_role[]);
  SELECT customer_id INTO v_customer FROM public.orders WHERE code = v_code LIMIT 1;
  IF v_customer IS NULL THEN RAISE EXCEPTION 'No order found for that code'; END IF;
  UPDATE public.orders SET status = 'COMPLETED', completed_at = now(), payment_status = 'Paid' WHERE code = v_code;
  PERFORM public._notify('{}', ARRAY[v_customer], 'ORDER_STATUS', 'Order claimed', format('Your order %s was claimed. Thank you!', v_code), '/customer', NULL);
  PERFORM public._log('ORDER_RELEASED', format('Pickup code %s', v_code));
END $$;

CREATE OR REPLACE FUNCTION public.save_product(p_id bigint, p jsonb)
RETURNS bigint LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_id bigint; v_gallery text[];
BEGIN
  PERFORM public._require(ARRAY['STAFF']::public.app_role[]);
  IF p ? 'gallery' THEN
    SELECT COALESCE(array_agg(g), '{}') INTO v_gallery FROM (
      SELECT trim(x) g FROM jsonb_array_elements_text(COALESCE(p->'gallery', '[]'::jsonb)) x WHERE trim(x) <> '' LIMIT 6) s;
  END IF;
  IF p_id IS NULL THEN
    INSERT INTO public.products(name, description, price, shelf_life_days, image_url, category, status, stock, source_material, source_location, featured, gallery, farmer_source, preorder_goal)
    VALUES (
      trim(p->>'name'), COALESCE(trim(p->>'description'), ''), (p->>'price')::numeric,
      COALESCE(NULLIF(p->>'shelfLifeDays', '')::int, 90), NULLIF(trim(p->>'imageUrl'), ''), trim(p->>'category'),
      COALESCE(NULLIF(p->>'status', ''), 'MARKET_READY')::public.product_status, COALESCE(NULLIF(p->>'stock', '')::int, 0),
      NULLIF(trim(p->>'sourceMaterial'), ''), NULLIF(trim(p->>'sourceLocation'), ''), COALESCE((p->>'featured')::boolean, false), COALESCE(v_gallery, '{}'),
      NULLIF(left(trim(p->>'farmerSource'), 150), ''), COALESCE(NULLIF(p->>'preorderGoal', '')::int, 100))
    RETURNING id INTO v_id;
    PERFORM public._log('PRODUCT_CREATED', trim(p->>'name'));
  ELSE
    UPDATE public.products SET
      name = COALESCE(NULLIF(trim(p->>'name'), ''), name),
      description = COALESCE(trim(p->>'description'), description),
      price = COALESCE(NULLIF(p->>'price', '')::numeric, price),
      shelf_life_days = COALESCE(NULLIF(p->>'shelfLifeDays', '')::int, shelf_life_days),
      image_url = CASE WHEN p ? 'imageUrl' THEN NULLIF(trim(p->>'imageUrl'), '') ELSE image_url END,
      category = COALESCE(NULLIF(trim(p->>'category'), ''), category),
      status = COALESCE(NULLIF(p->>'status', '')::public.product_status, status),
      stock = COALESCE(NULLIF(p->>'stock', '')::int, stock),
      source_material = CASE WHEN p ? 'sourceMaterial' THEN NULLIF(trim(p->>'sourceMaterial'), '') ELSE source_material END,
      source_location = CASE WHEN p ? 'sourceLocation' THEN NULLIF(trim(p->>'sourceLocation'), '') ELSE source_location END,
      farmer_source = CASE WHEN p ? 'farmerSource' THEN NULLIF(left(trim(p->>'farmerSource'), 150), '') ELSE farmer_source END,
      preorder_goal = COALESCE(NULLIF(p->>'preorderGoal', '')::int, preorder_goal),
      featured = COALESCE((p->>'featured')::boolean, featured),
      gallery = COALESCE(v_gallery, gallery)
    WHERE id = p_id RETURNING id INTO v_id;
    IF v_id IS NULL THEN RAISE EXCEPTION 'Record not found'; END IF;
    PERFORM public._log('PRODUCT_UPDATED', format('Product #%s', p_id));
  END IF;
  RETURN v_id;
END $$;