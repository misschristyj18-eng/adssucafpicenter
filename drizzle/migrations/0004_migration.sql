-- Sample orders, inquiries, reviews and ideas for the demo accounts (SAMPLE / SYNTHETIC).
-- Only runs when the demo accounts exist.
DO $$
DECLARE
  c1 uuid := 'a0000000-0000-4000-8000-000000000004';
  c2 uuid := 'a0000000-0000-4000-8000-000000000005';
  m1 uuid := 'a0000000-0000-4000-8000-000000000006';
  i1 bigint; i2 bigint;
  d record; n int := 10;
BEGIN
  IF (SELECT count(*) FROM public.profiles WHERE id IN (c1, c2, m1)) < 3 THEN RETURN; END IF;

  INSERT INTO public.orders (customer_id, customer_name, product_id, quantity, type, status, code, batch_id) VALUES
  (c1, 'Juan Dela Cruz', 1, 3, 'PRE_ORDER', 'PENDING', 'ORD-DEMO01', NULL),
  (c2, 'Maria Santos', 2, 2, 'REGULAR', 'PENDING', 'ORD-DEMO02', NULL),
  (c1, 'Juan Dela Cruz', 2, 4, 'REGULAR', 'COMPLETED', 'ORD-DEMO03', NULL);
  UPDATE public.orders SET completed_at = now() WHERE code = 'ORD-DEMO03';

  -- Demo sales history over the last 30 days so the analytics charts have data
  FOR d IN SELECT * FROM (VALUES (1,1,6),(2,2,5),(3,1,4),(4,2,8),(6,1,3),(8,2,6),(9,1,7),(11,2,2),(13,1,5),(16,2,4),(20,1,9),(24,2,3),(27,1,6)) v(ago, pid, qty) LOOP
    INSERT INTO public.orders (customer_id, customer_name, product_id, quantity, type, status, code, created_at, completed_at)
    VALUES (CASE WHEN d.ago % 2 = 1 THEN c1 ELSE c2 END, CASE WHEN d.ago % 2 = 1 THEN 'Juan Dela Cruz' ELSE 'Maria Santos' END,
            d.pid, d.qty, 'REGULAR', 'COMPLETED', 'ORD-DEMO' || n, now() - make_interval(days => d.ago), now() - make_interval(days => d.ago));
    n := n + 1;
  END LOOP;

  INSERT INTO public.inquiries (user_id, msme_name, email, message, type, product_name, quantity, needed_by, created_at) VALUES
  (m1, 'Bunawan Food Trading', 'msme@example.com', 'We want to order 200 packs of Catfish Crackers for resale. Do you offer bulk pricing?', 'GENERAL', NULL, NULL, NULL, now() - interval '2 minutes'),
  (NULL, 'Agusan Sari-Sari Network', 'network@example.com', 'Can we partner to sell CAFPI products in our stores?', 'GENERAL', NULL, NULL, NULL, now() - interval '1 minute'),
  (m1, 'Bunawan Food Trading', 'msme@example.com', 'Bulk quote request: 200 packs of Catfish Crackers (Mango). Demo request for resale in our stores.', 'BULK_ORDER', 'Catfish Crackers (Mango)', 200, now() + interval '21 days', now());

  INSERT INTO public.reviews (product_id, user_id, reviewer_name, rating, comment) VALUES
  (1, c1, 'Juan Dela Cruz', 5, 'Crunchy and the mango flavor is great!'),
  (1, c2, 'Maria Santos', 4, 'Nice snack, please make a bigger pack.');

  INSERT INTO public.ideas (title, description, author_id, author_name) VALUES ('Banana Chips from local saba', 'Use saba bananas from nearby farms.', c1, 'Juan Dela Cruz') RETURNING id INTO i1;
  INSERT INTO public.ideas (title, description, author_id, author_name, status) VALUES ('Tilapia Skin Chicharon', 'Turn fish skin by-product into a snack.', c2, 'Maria Santos', 'UNDER_REVIEW') RETURNING id INTO i2;
  INSERT INTO public.ideas (title, description, author_id, author_name) VALUES ('Gift Box Set', 'A pasalubong box with 4 CAFPI snacks.', m1, 'Bunawan Food Trading');
  INSERT INTO public.idea_votes (idea_id, user_id) VALUES (i1, c2), (i1, m1), (i2, c1);

  UPDATE public.alert_config SET updated_by = 'a0000000-0000-4000-8000-000000000001' WHERE id = 1;
END $$;