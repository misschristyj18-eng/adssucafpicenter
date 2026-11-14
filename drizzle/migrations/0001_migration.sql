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
    INSERT INTO public.products(name, description, price, shelf_life_days, image_url, category, status, stock, source_material, source_location, featured, gallery)
    VALUES (
      trim(p->>'name'), COALESCE(trim(p->>'description'), ''), (p->>'price')::numeric,
      COALESCE(NULLIF(p->>'shelfLifeDays', '')::int, 90), NULLIF(trim(p->>'imageUrl'), ''), trim(p->>'category'),
      COALESCE(NULLIF(p->>'status', ''), 'MARKET_READY')::public.product_status, COALESCE(NULLIF(p->>'stock', '')::int, 0),
      NULLIF(trim(p->>'sourceMaterial'), ''), NULLIF(trim(p->>'sourceLocation'), ''), COALESCE((p->>'featured')::boolean, false), COALESCE(v_gallery, '{}'))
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
      featured = COALESCE((p->>'featured')::boolean, featured),
      gallery = COALESCE(v_gallery, gallery)
    WHERE id = p_id RETURNING id INTO v_id;
    IF v_id IS NULL THEN RAISE EXCEPTION 'Record not found'; END IF;
    PERFORM public._log('PRODUCT_UPDATED', format('Product #%s', p_id));
  END IF;
  RETURN v_id;
END $$;

CREATE OR REPLACE FUNCTION public.delete_product(p_id bigint)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  PERFORM public._require(ARRAY['STAFF']::public.app_role[]);
  IF EXISTS (SELECT 1 FROM public.orders WHERE product_id = p_id) THEN
    RAISE EXCEPTION 'This product has order history and cannot be deleted. Set its status to Under Research and stock to 0 instead.';
  END IF;
  DELETE FROM public.products WHERE id = p_id;
  PERFORM public._log('PRODUCT_DELETED', format('Product #%s', p_id));
END $$;

CREATE OR REPLACE FUNCTION public.product_popularity()
RETURNS TABLE(product_id bigint, qty bigint) LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT o.product_id, COALESCE(sum(o.quantity), 0)::bigint FROM public.orders o GROUP BY o.product_id
$$;

CREATE OR REPLACE FUNCTION public.create_batch(p_product_id bigint, p_mfg_date date, p_quantity int, p_exp_date date DEFAULT NULL)
RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_p public.products; v_mfg timestamptz; v_exp timestamptz; v_prefix text; v_code text; v_qty int := COALESCE(p_quantity, 0);
BEGIN
  PERFORM public._require(ARRAY['PROD_STAFF']::public.app_role[]);
  SELECT * INTO v_p FROM public.products WHERE id = p_product_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Product not found'; END IF;
  IF v_qty < 0 OR v_qty > 100000 THEN RAISE EXCEPTION 'Packs produced must be a whole number from 0 to 100000'; END IF;
  v_mfg := COALESCE(p_mfg_date::timestamptz, now());
  v_exp := COALESCE(p_exp_date::timestamptz, v_mfg + make_interval(days => v_p.shelf_life_days));
  IF v_exp <= v_mfg THEN RAISE EXCEPTION 'Expiry date must be after the manufacturing date'; END IF;
  SELECT left(regexp_replace(upper(string_agg(left(w, 1), '')), '[^A-Z]', '', 'g'), 4) INTO v_prefix
  FROM regexp_split_to_table(v_p.name, ' ') w WHERE w <> '';
  v_prefix := COALESCE(NULLIF(v_prefix, ''), 'B');
  LOOP
    v_code := format('%s-%s-%s', v_prefix, to_char(v_mfg AT TIME ZONE 'UTC', 'YYMMDD'), (100 + floor(random() * 900))::int);
    EXIT WHEN NOT EXISTS (SELECT 1 FROM public.batches WHERE batch_code = v_code);
  END LOOP;
  INSERT INTO public.batches(product_id, batch_code, mfg_date, exp_date, qr_url, quantity)
  VALUES (v_p.id, v_code, v_mfg, v_exp, '/trace/' || v_code, v_qty);
  UPDATE public.products SET stock = stock + v_qty WHERE id = v_p.id;
  PERFORM public._log('BATCH_CREATED', format('Product #%s, %s packs', v_p.id, v_qty));
  RETURN v_code;
END $$;

CREATE OR REPLACE FUNCTION public.create_order(p_items jsonb, p_type public.order_type DEFAULT 'REGULAR')
RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_uid uuid := auth.uid(); v_name text; v_code text; v_item record; v_p public.products; v_count int := 0; v_ids bigint[] := '{}';
BEGIN
  PERFORM public._require(ARRAY['CUSTOMER']::public.app_role[]);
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
    INSERT INTO public.orders(customer_id, customer_name, product_id, quantity, type, code)
    VALUES (v_uid, COALESCE(v_name, ''), v_p.id, v_item.qty, p_type, v_code);
    v_count := v_count + 1;
    v_ids := v_ids || v_p.id;
  END LOOP;
  PERFORM public._notify(ARRAY['STAFF','ADMIN']::public.app_role[], '{}', 'NEW_ORDER', 'New order',
    format('%s placed %s (%s) with %s item(s).', v_name, CASE WHEN p_type = 'PRE_ORDER' THEN 'a pre-order' ELSE 'an order' END, v_code, v_count), '/staff/orders', NULL);
  IF p_type = 'PRE_ORDER' THEN
    PERFORM public._notify(ARRAY['PROD_STAFF']::public.app_role[], '{}', 'NEW_ORDER', 'New pre-order', format('%s pre-ordered (%s). Check the planner.', v_name, v_code), '/prod/planner', NULL);
  ELSE
    PERFORM public._check_low_stock(v_ids);
  END IF;
  PERFORM public._log('ORDER_PLACED', format('%s item(s), %s', jsonb_array_length(p_items), p_type));
  RETURN v_code;
END $$;

CREATE OR REPLACE FUNCTION public.cancel_order(p_order_id bigint)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE o public.orders;
BEGIN
  PERFORM public._require(ARRAY['CUSTOMER']::public.app_role[]);
  SELECT * INTO o FROM public.orders WHERE id = p_order_id FOR UPDATE;
  IF NOT FOUND OR o.customer_id <> auth.uid() THEN RAISE EXCEPTION 'Order not found'; END IF;
  IF o.status <> 'PENDING' THEN RAISE EXCEPTION 'Only pending orders can be cancelled'; END IF;
  DELETE FROM public.orders WHERE id = o.id;
  IF o.type = 'REGULAR' THEN UPDATE public.products SET stock = stock + o.quantity WHERE id = o.product_id; END IF;
END $$;

CREATE OR REPLACE FUNCTION public.update_order_status(p_order_id bigint, p_status public.order_status)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE o public.orders; v_pname text;
BEGIN
  PERFORM public._require(ARRAY['STAFF']::public.app_role[]);
  UPDATE public.orders SET status = p_status, completed_at = CASE WHEN p_status = 'COMPLETED' THEN now() ELSE NULL END
  WHERE id = p_order_id RETURNING * INTO o;
  IF o.id IS NULL THEN RAISE EXCEPTION 'Record not found'; END IF;
  SELECT name INTO v_pname FROM public.products WHERE id = o.product_id;
  PERFORM public._notify('{}', ARRAY[o.customer_id], 'ORDER_STATUS', 'Order update', format('Your order %s (%s) is now %s.', o.code, v_pname, p_status), '/customer', NULL);
  PERFORM public._log('ORDER_STATUS', format('Order #%s -> %s', p_order_id, p_status));
END $$;

CREATE OR REPLACE FUNCTION public.complete_by_code(p_code text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_code text := upper(left(trim(p_code), 20)); v_customer uuid;
BEGIN
  PERFORM public._require(ARRAY['STAFF']::public.app_role[]);
  SELECT customer_id INTO v_customer FROM public.orders WHERE code = v_code LIMIT 1;
  IF v_customer IS NULL THEN RAISE EXCEPTION 'No order found for that code'; END IF;
  UPDATE public.orders SET status = 'COMPLETED', completed_at = now() WHERE code = v_code;
  PERFORM public._notify('{}', ARRAY[v_customer], 'ORDER_STATUS', 'Order claimed', format('Your order %s was claimed. Thank you!', v_code), '/customer', NULL);
  PERFORM public._log('ORDER_RELEASED', format('Pickup code %s', v_code));
END $$;

CREATE OR REPLACE FUNCTION public.allocate_order(p_order_id bigint, p_batch_id bigint)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE o public.orders; b public.batches;
BEGIN
  PERFORM public._require(ARRAY['PROD_STAFF']::public.app_role[]);
  SELECT * INTO o FROM public.orders WHERE id = p_order_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'Order not found'; END IF;
  IF p_batch_id IS NOT NULL THEN
    SELECT * INTO b FROM public.batches WHERE id = p_batch_id;
    IF NOT FOUND OR b.product_id <> o.product_id THEN RAISE EXCEPTION 'That batch is for a different product'; END IF;
  END IF;
  UPDATE public.orders SET batch_id = p_batch_id WHERE id = o.id;
END $$;

CREATE OR REPLACE FUNCTION public.adjust_stock(p_product_id bigint, p_delta int DEFAULT NULL, p_set int DEFAULT NULL)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_count int;
BEGIN
  PERFORM public._require(ARRAY['PROD_STAFF','STAFF']::public.app_role[]);
  IF p_set IS NOT NULL THEN
    IF p_set < 0 OR p_set > 100000 THEN RAISE EXCEPTION 'Stock must be a whole number from 0 to 100000'; END IF;
    UPDATE public.products SET stock = p_set WHERE id = p_product_id;
  ELSE
    IF p_delta IS NULL OR p_delta < -100000 OR p_delta > 100000 THEN RAISE EXCEPTION 'Change must be a whole number from -100000 to 100000'; END IF;
    UPDATE public.products SET stock = stock + p_delta WHERE id = p_product_id AND stock + p_delta >= 0;
    GET DIAGNOSTICS v_count = ROW_COUNT;
    IF v_count = 0 THEN RAISE EXCEPTION 'Not enough stock to remove that many packs'; END IF;
  END IF;
  PERFORM public._check_low_stock(ARRAY[p_product_id]);
  PERFORM public._log('STOCK_ADJUSTED', format('Product #%s: %s', p_product_id,
    CASE WHEN p_set IS NOT NULL THEN 'set to ' || p_set ELSE (CASE WHEN p_delta > 0 THEN '+' ELSE '' END) || p_delta END));
END $$;