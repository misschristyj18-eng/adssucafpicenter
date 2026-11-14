CREATE OR REPLACE FUNCTION public.set_alert_config(p_days int, p_product_ids bigint[], p_batch_ids bigint[])
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  PERFORM public._require(ARRAY['PROD_STAFF']::public.app_role[]);
  IF p_days IS NULL OR p_days < 1 OR p_days > 365 THEN RAISE EXCEPTION 'Days before expiry must be a whole number from 1 to 365'; END IF;
  INSERT INTO public.alert_config(id, days_before_expiry, updated_by, monitor_product_ids, monitor_batch_ids, updated_at)
  VALUES (1, p_days, auth.uid(), COALESCE((SELECT array_agg(DISTINCT x) FROM unnest(p_product_ids) x), '{}'), COALESCE((SELECT array_agg(DISTINCT x) FROM unnest(p_batch_ids) x), '{}'), now())
  ON CONFLICT (id) DO UPDATE SET days_before_expiry = EXCLUDED.days_before_expiry, updated_by = EXCLUDED.updated_by,
    monitor_product_ids = EXCLUDED.monitor_product_ids, monitor_batch_ids = EXCLUDED.monitor_batch_ids, updated_at = now();
  PERFORM public._log('EXPIRY_SETTINGS', format('%s days', p_days));
END $$;

CREATE OR REPLACE FUNCTION public.expiring_batches()
RETURNS SETOF public.batches LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  WITH cfg AS (
    SELECT COALESCE((SELECT days_before_expiry FROM public.alert_config WHERE id = 1), 3) AS d,
           COALESCE((SELECT monitor_product_ids FROM public.alert_config WHERE id = 1), '{}') AS p,
           COALESCE((SELECT monitor_batch_ids FROM public.alert_config WHERE id = 1), '{}') AS b
  )
  SELECT bt.* FROM public.batches bt, cfg
  WHERE bt.exp_date >= now() AND bt.exp_date <= now() + make_interval(days => cfg.d)
    AND ((cardinality(cfg.p) = 0 AND cardinality(cfg.b) = 0) OR bt.product_id = ANY(cfg.p) OR bt.id = ANY(cfg.b))
  ORDER BY bt.exp_date
$$;

CREATE OR REPLACE FUNCTION public.sync_expiry()
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE b record;
BEGIN
  IF NOT public.has_any_role(auth.uid(), ARRAY['STAFF','PROD_STAFF','ADMIN']::public.app_role[]) THEN RETURN; END IF;
  FOR b IN SELECT e.id, e.batch_code, e.exp_date, p.name FROM public.expiring_batches() e JOIN public.products p ON p.id = e.product_id LOOP
    PERFORM public._notify(ARRAY['STAFF','PROD_STAFF','ADMIN']::public.app_role[], '{}', 'EXPIRING', 'Batch expiring soon',
      format('%s (%s) expires on %s.', b.name, b.batch_code, to_char(b.exp_date AT TIME ZONE 'Asia/Manila', 'FMMM/FMDD/YYYY')), '/prod/alerts', format('EXP-%s', b.id));
  END LOOP;
END $$;

CREATE OR REPLACE FUNCTION public.create_inquiry(p_msme_name text, p_message text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_name text := trim(COALESCE(p_msme_name, '')); v_msg text := trim(COALESCE(p_message, ''));
BEGIN
  PERFORM public._require(ARRAY['MSME']::public.app_role[]);
  IF char_length(v_name) < 1 OR char_length(v_name) > 100 THEN RAISE EXCEPTION 'Business name is required (up to 100 characters)'; END IF;
  IF char_length(v_msg) < 10 OR char_length(v_msg) > 1500 THEN RAISE EXCEPTION 'Message must be 10 to 1500 characters'; END IF;
  INSERT INTO public.inquiries(user_id, msme_name, email, message)
  SELECT auth.uid(), v_name, email, v_msg FROM public.profiles WHERE id = auth.uid();
  PERFORM public._notify(ARRAY['STAFF','ADMIN']::public.app_role[], '{}', 'NEW_INQUIRY', 'New MSME inquiry', format('%s sent an inquiry.', v_name), '/staff/inquiries', NULL);
END $$;

CREATE OR REPLACE FUNCTION public.create_bulk_request(p_product_id bigint, p_quantity int, p_msme_name text, p_notes text, p_needed_by date)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_p public.products; v_name text := trim(COALESCE(p_msme_name, '')); v_notes text := trim(COALESCE(p_notes, ''));
BEGIN
  PERFORM public._require(ARRAY['MSME']::public.app_role[]);
  SELECT * INTO v_p FROM public.products WHERE id = p_product_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'Product not found'; END IF;
  IF p_quantity IS NULL OR p_quantity < 20 OR p_quantity > 100000 THEN RAISE EXCEPTION 'Quantity must be a whole number from 20 to 100000'; END IF;
  IF char_length(v_name) < 1 OR char_length(v_name) > 100 THEN RAISE EXCEPTION 'Business name is required (up to 100 characters)'; END IF;
  IF char_length(v_notes) > 800 THEN RAISE EXCEPTION 'Notes must be at most 800 characters'; END IF;
  IF p_needed_by IS NOT NULL AND p_needed_by < (now() - interval '1 day')::date THEN RAISE EXCEPTION 'Choose a valid date when you need the order'; END IF;
  INSERT INTO public.inquiries(user_id, msme_name, email, message, type, product_name, quantity, needed_by)
  SELECT auth.uid(), v_name, email,
    format('Bulk quote request: %s packs of %s.%s', p_quantity, v_p.name, CASE WHEN v_notes <> '' THEN ' ' || v_notes ELSE '' END),
    'BULK_ORDER', v_p.name, p_quantity, p_needed_by
  FROM public.profiles WHERE id = auth.uid();
  PERFORM public._notify(ARRAY['STAFF','ADMIN']::public.app_role[], '{}', 'NEW_INQUIRY', 'New bulk order request', format('%s requests %s packs of %s.', v_name, p_quantity, v_p.name), '/staff/inquiries', NULL);
  PERFORM public._log('BULK_REQUEST', format('%s packs, product #%s', p_quantity, p_product_id));
END $$;

CREATE OR REPLACE FUNCTION public.update_inquiry_status(p_id bigint, p_status public.inquiry_status)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  PERFORM public._require(ARRAY['STAFF']::public.app_role[]);
  UPDATE public.inquiries SET status = p_status WHERE id = p_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'Record not found'; END IF;
  PERFORM public._log('INQUIRY_STATUS', format('Inquiry #%s -> %s', p_id, p_status));
END $$;

CREATE OR REPLACE FUNCTION public.set_user_role(p_user_id uuid, p_role public.app_role)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_email text;
BEGIN
  PERFORM public._require('{}'::public.app_role[]);
  IF p_user_id = auth.uid() AND p_role <> 'ADMIN' THEN RAISE EXCEPTION 'You cannot remove your own admin role'; END IF;
  UPDATE public.user_roles SET role = p_role WHERE user_id = p_user_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'Record not found'; END IF;
  SELECT email INTO v_email FROM public.profiles WHERE id = p_user_id;
  PERFORM public._log('ROLE_CHANGED', format('%s -> %s', v_email, p_role));
END $$;

CREATE OR REPLACE FUNCTION public.list_users()
RETURNS TABLE(id uuid, name text, email text, role public.app_role, created_at timestamptz) LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
BEGIN
  PERFORM public._require('{}'::public.app_role[]);
  RETURN QUERY SELECT p.id, p.name, p.email, r.role, p.created_at FROM public.profiles p LEFT JOIN public.user_roles r ON r.user_id = p.id ORDER BY p.created_at, p.email;
END $$;

CREATE OR REPLACE FUNCTION public.get_stats()
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
BEGIN
  PERFORM public._require(ARRAY['STAFF']::public.app_role[]);
  RETURN jsonb_build_object(
    'users', (SELECT count(*) FROM public.profiles),
    'products', (SELECT count(*) FROM public.products),
    'orders', (SELECT count(*) FROM public.orders),
    'pendingOrders', (SELECT count(*) FROM public.orders WHERE status = 'PENDING'),
    'preOrders', (SELECT count(*) FROM public.orders WHERE type = 'PRE_ORDER'),
    'pendingInquiries', (SELECT count(*) FROM public.inquiries WHERE status = 'PENDING'),
    'batches', (SELECT count(*) FROM public.batches));
END $$;

CREATE OR REPLACE FUNCTION public.log_login()
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF auth.uid() IS NULL THEN RETURN; END IF;
  PERFORM public._log('LOGIN', 'Signed in');
END $$;

CREATE OR REPLACE FUNCTION public.add_review(p_product_id bigint, p_rating int, p_comment text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_comment text := trim(COALESCE(p_comment, '')); v_name text;
BEGIN
  PERFORM public._require(ARRAY['CUSTOMER']::public.app_role[]);
  IF p_rating IS NULL OR p_rating < 1 OR p_rating > 5 THEN RAISE EXCEPTION 'Rating must be a whole number from 1 to 5'; END IF;
  IF char_length(v_comment) < 1 OR char_length(v_comment) > 500 THEN RAISE EXCEPTION 'Review must be 1 to 500 characters'; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.orders WHERE customer_id = auth.uid() AND product_id = p_product_id AND status = 'COMPLETED') THEN
    RAISE EXCEPTION 'You can review a product after your order for it is completed.';
  END IF;
  SELECT name INTO v_name FROM public.profiles WHERE id = auth.uid();
  INSERT INTO public.reviews(product_id, user_id, reviewer_name, rating, comment) VALUES (p_product_id, auth.uid(), COALESCE(v_name, ''), p_rating, v_comment)
  ON CONFLICT (product_id, user_id) DO UPDATE SET rating = EXCLUDED.rating, comment = EXCLUDED.comment, reviewer_name = EXCLUDED.reviewer_name;
END $$;

CREATE OR REPLACE FUNCTION public.list_ideas()
RETURNS TABLE(id bigint, title text, description text, status text, author_name text, votes bigint, created_at timestamptz)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT i.id, i.title, i.description, i.status, i.author_name, (SELECT count(*) FROM public.idea_votes v WHERE v.idea_id = i.id) AS votes, i.created_at
  FROM public.ideas i ORDER BY votes DESC, i.id DESC
$$;

CREATE OR REPLACE FUNCTION public.add_idea(p_title text, p_description text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_title text := trim(COALESCE(p_title, '')); v_desc text := trim(COALESCE(p_description, '')); v_name text;
BEGIN
  PERFORM public._require(ARRAY['CUSTOMER','MSME']::public.app_role[]);
  IF char_length(v_title) < 1 OR char_length(v_title) > 100 THEN RAISE EXCEPTION 'Title must be 1 to 100 characters'; END IF;
  IF char_length(v_desc) > 500 THEN RAISE EXCEPTION 'Description must be at most 500 characters'; END IF;
  SELECT name INTO v_name FROM public.profiles WHERE id = auth.uid();
  INSERT INTO public.ideas(title, description, author_id, author_name) VALUES (v_title, v_desc, auth.uid(), COALESCE(v_name, ''));
END $$;

CREATE OR REPLACE FUNCTION public.toggle_vote(p_idea_id bigint)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  PERFORM public._require(ARRAY['ADMIN','STAFF','PROD_STAFF','CUSTOMER','MSME']::public.app_role[]);
  IF EXISTS (SELECT 1 FROM public.idea_votes WHERE idea_id = p_idea_id AND user_id = auth.uid()) THEN
    DELETE FROM public.idea_votes WHERE idea_id = p_idea_id AND user_id = auth.uid();
    RETURN false;
  END IF;
  INSERT INTO public.idea_votes(idea_id, user_id) VALUES (p_idea_id, auth.uid());
  RETURN true;
END $$;

CREATE OR REPLACE FUNCTION public.set_idea_status(p_id bigint, p_status text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  PERFORM public._require(ARRAY['STAFF']::public.app_role[]);
  IF p_status NOT IN ('OPEN','UNDER_REVIEW','TEST_BATCH') THEN RAISE EXCEPTION 'Status must be one of: OPEN, UNDER_REVIEW, TEST_BATCH'; END IF;
  UPDATE public.ideas SET status = p_status WHERE id = p_id;
END $$;

CREATE OR REPLACE FUNCTION public.save_site(p jsonb)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE k text; v text;
BEGIN
  PERFORM public._require(ARRAY['STAFF']::public.app_role[]);
  FOREACH k IN ARRAY ARRAY['address','phone','email','hours','about'] LOOP
    IF p ? k THEN
      v := trim(COALESCE(p->>k, ''));
      IF char_length(v) > (CASE WHEN k = 'about' THEN 1000 ELSE 200 END) THEN RAISE EXCEPTION '% is too long', k; END IF;
      INSERT INTO public.site_settings(key, value) VALUES (k, v) ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value;
    END IF;
  END LOOP;
  PERFORM public._log('SITE_CONTENT_EDITED', 'Homepage details');
END $$;

CREATE OR REPLACE FUNCTION public.add_announcement(p_title text, p_body text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  PERFORM public._require(ARRAY['STAFF']::public.app_role[]);
  INSERT INTO public.announcements(title, body) VALUES (trim(p_title), trim(p_body));
  PERFORM public._log('ANNOUNCEMENT_POSTED', trim(p_title));
END $$;

CREATE OR REPLACE FUNCTION public.delete_announcement(p_id bigint)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  PERFORM public._require(ARRAY['STAFF']::public.app_role[]);
  DELETE FROM public.announcements WHERE id = p_id;
END $$;

CREATE OR REPLACE FUNCTION public.get_impact()
RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT jsonb_build_object(
    'products', (SELECT count(*) FROM public.products),
    'batches', (SELECT count(*) FROM public.batches),
    'customers', (SELECT count(*) FROM public.user_roles WHERE role = 'CUSTOMER'),
    'ideas', (SELECT count(*) FROM public.ideas),
    'orders', (SELECT count(*) FROM public.orders),
    'packs', (SELECT COALESCE(sum(quantity), 0) FROM public.orders),
    'marketReady', (SELECT count(*) FROM public.products WHERE status = 'MARKET_READY'),
    'inDevelopment', (SELECT count(*) FROM public.products WHERE status <> 'MARKET_READY'),
    'localSources', (SELECT count(DISTINCT source_location) FROM public.products WHERE source_location IS NOT NULL AND source_location <> ''),
    'sources', COALESCE((SELECT jsonb_agg(jsonb_build_object('sourceMaterial', source_material, 'sourceLocation', source_location) ORDER BY id) FROM public.products WHERE source_material IS NOT NULL), '[]'::jsonb),
    'top', COALESCE((SELECT jsonb_agg(t) FROM (SELECT p.name, sum(o.quantity)::int AS qty FROM public.orders o JOIN public.products p ON p.id = o.product_id GROUP BY p.name ORDER BY 2 DESC LIMIT 5) t), '[]'::jsonb)
  )
$$;

CREATE OR REPLACE FUNCTION public._chat_partner_roles(_role public.app_role)
RETURNS public.app_role[] LANGUAGE sql IMMUTABLE AS $$
  SELECT CASE WHEN _role = 'MSME' THEN ARRAY['ADMIN','STAFF','PROD_STAFF']::public.app_role[]
              ELSE ARRAY['ADMIN','STAFF','PROD_STAFF','MSME']::public.app_role[] END
$$;

CREATE OR REPLACE FUNCTION public.chat_contacts()
RETURNS TABLE(id uuid, name text, role public.app_role, last_message text, last_at timestamptz, unread bigint)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE v_role public.app_role;
BEGIN
  v_role := public._require(ARRAY['STAFF','PROD_STAFF','MSME']::public.app_role[]);
  RETURN QUERY
  SELECT p.id, p.name, r.role,
    (SELECT m.content FROM public.messages m WHERE (m.sender_id = auth.uid() AND m.receiver_id = p.id) OR (m.sender_id = p.id AND m.receiver_id = auth.uid()) ORDER BY m.created_at DESC LIMIT 1),
    (SELECT max(m.created_at) FROM public.messages m WHERE (m.sender_id = auth.uid() AND m.receiver_id = p.id) OR (m.sender_id = p.id AND m.receiver_id = auth.uid())),
    (SELECT count(*) FROM public.messages m WHERE m.sender_id = p.id AND m.receiver_id = auth.uid() AND NOT m.is_read)
  FROM public.profiles p JOIN public.user_roles r ON r.user_id = p.id
  WHERE p.id <> auth.uid() AND r.role = ANY(public._chat_partner_roles(v_role))
  ORDER BY 5 DESC NULLS LAST, p.name;
END $$;

CREATE OR REPLACE FUNCTION public.send_message(p_receiver uuid, p_content text)
RETURNS public.messages LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_role public.app_role; v_other public.app_role; v_content text := trim(COALESCE(p_content, '')); m public.messages;
BEGIN
  v_role := public._require(ARRAY['STAFF','PROD_STAFF','MSME']::public.app_role[]);
  SELECT role INTO v_other FROM public.user_roles WHERE user_id = p_receiver;
  IF v_other IS NULL OR p_receiver = auth.uid() OR NOT (v_other = ANY(public._chat_partner_roles(v_role))) THEN RAISE EXCEPTION 'Contact not found'; END IF;
  IF char_length(v_content) < 1 OR char_length(v_content) > 1000 THEN RAISE EXCEPTION 'Message must be 1 to 1000 characters'; END IF;
  IF (SELECT count(*) FROM public.messages WHERE sender_id = auth.uid() AND created_at > now() - interval '1 minute') >= 30 THEN
    RAISE EXCEPTION 'You are sending messages too fast. Please wait a moment.';
  END IF;
  INSERT INTO public.messages(sender_id, receiver_id, content) VALUES (auth.uid(), p_receiver, v_content) RETURNING * INTO m;
  RETURN m;
END $$;

CREATE OR REPLACE FUNCTION public.mark_thread_read(p_other uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF auth.uid() IS NULL THEN RETURN; END IF;
  UPDATE public.messages SET is_read = true WHERE sender_id = p_other AND receiver_id = auth.uid() AND NOT is_read;
END $$;

REVOKE EXECUTE ON ALL FUNCTIONS IN SCHEMA public FROM anon;
GRANT EXECUTE ON FUNCTION public.product_popularity() TO anon;
GRANT EXECUTE ON FUNCTION public.list_ideas() TO anon;
GRANT EXECUTE ON FUNCTION public.get_impact() TO anon;
REVOKE EXECUTE ON FUNCTION public._chat_partner_roles(public.app_role) FROM PUBLIC, authenticated;