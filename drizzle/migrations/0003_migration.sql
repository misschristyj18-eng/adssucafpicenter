-- Sample catalog data (SAMPLE / SYNTHETIC, from the original seed script)
INSERT INTO public.products (id, name, price, category, shelf_life_days, image_url, description, status, stock, source_material, source_location, featured, gallery) VALUES
(1, 'Catfish Crackers (Mango)', 45, 'Fish Crackers', 90, '/__l5e/assets-v1/aee3e56e-691c-4cee-b0ff-3254953cf28d/product-catfish.jpg', 'Crispy catfish crackers with mango flavor. Net weight 30g. (SAMPLE DATA)', 'MARKET_READY', 40, 'Catfish and mango', 'Agusan del Sur fish growers', true, '{}'),
(2, 'Tilapia with Giant Swamp Taro', 45, 'Fish Crackers', 90, '/__l5e/assets-v1/bfc3daa5-2cd6-42a7-93e5-49aef95f28ec/product-tilapia.jpg', 'Crackers made from tilapia and giant swamp taro. Net weight 30g. (SAMPLE DATA)', 'MARKET_READY', 35, 'Tilapia and giant swamp taro', 'Bunawan, Agusan del Sur', true, '{}'),
(3, 'Carp Chips - Teriyaki', 40, 'Fish Chips', 90, '/__l5e/assets-v1/89547413-ca60-488a-8a4c-bf4f11115e9c/product-teriyaki.jpg', 'Crunchy carp chips with bold and savory teriyaki flavor. 30g. (SAMPLE DATA)', 'MARKET_READY', 50, 'Carp', 'Agusan del Sur fish growers', true, '{}'),
(4, 'Carp Chips - Sweet & Spicy', 40, 'Fish Chips', 90, '/__l5e/assets-v1/dc14003c-8845-45fe-9ed5-ae328480c56f/product-sweet-spicy.jpg', 'Crunchy carp chips with a sweet honey and spicy kick. 30g. (SAMPLE DATA)', 'MARKET_READY', 50, 'Carp', 'Agusan del Sur fish growers', false, '{}'),
(5, 'Cacao Chips', 50, 'Plant-Based Chips', 120, '/__l5e/assets-v1/c3d59081-7cb1-4cb5-8157-80bb2607898f/product-cacao.jpg', 'Chips made from cacao endocarp, a sustainable use of cacao by-products. 30g. (SAMPLE DATA)', 'PILOT', 0, 'Cacao endocarp (by-product)', 'Local cacao farmers', false, '{}'),
(6, 'Corn Chips', 35, 'Plant-Based Chips', 120, '/__l5e/assets-v1/c9db7687-72a5-4f61-bd4c-c3533c6d139d/product-corn.jpg', 'Crunchy corn chips crafted from local corn. 30g. (SAMPLE DATA)', 'MARKET_READY', 0, 'Corn', 'Local corn farmers', false, '{}'),
(7, 'Dehydrated Haluan', 120, 'Dried Fish', 60, '/__l5e/assets-v1/76e70975-2190-4d1c-ba09-dd51b03f4edb/product-haluan.jpg', 'Ready-to-fry dehydrated haluan, produced in a sanitized cabinet dehydrator. 150g. (SAMPLE DATA)', 'MARKET_READY', 8, 'Haluan (snakehead)', 'Agusan del Sur fish growers', true,
  ARRAY['/__l5e/assets-v1/9406bacb-5a04-4a3d-b156-3d7d7727e884/product-haluan-dehydrator.jpg', '/__l5e/assets-v1/97e540e7-58b9-4541-9a46-bee55d200502/product-haluan-packs.jpg']);
SELECT setval(pg_get_serial_sequence('public.products', 'id'), (SELECT max(id) FROM public.products));

INSERT INTO public.journey_steps (product_id, step_number, title, description) VALUES
(1, 1, 'Local Fish Sourcing', 'Catfish is sourced from local fish growers in Agusan del Sur.'),
(1, 2, 'Cleaning and Preparation', 'Fish is cleaned, deboned, and processed into a smooth paste.'),
(1, 3, 'Mixing and Forming', 'The paste is mixed with ingredients, flavored with mango, and sheeted.'),
(1, 4, 'Cutting and Frying', 'Sheets are cut into crackers, dried, and fried until crispy.'),
(1, 5, 'Packing and Labeling', 'Crackers are packed in 30g pouches with the batch label and QR code.');

INSERT INTO public.batches (id, product_id, batch_code, mfg_date, exp_date, qr_url, quantity) VALUES
(1, 1, 'CCM-DEMO-001', now() - interval '88 days', now() + interval '2 days', '/trace/CCM-DEMO-001', 40),
(2, 2, 'TWG-DEMO-002', now() - interval '10 days', now() + interval '80 days', '/trace/TWG-DEMO-002', 35);
SELECT setval(pg_get_serial_sequence('public.batches', 'id'), (SELECT max(id) FROM public.batches));

INSERT INTO public.alert_config (id, days_before_expiry) VALUES (1, 3);

INSERT INTO public.site_settings (key, value) VALUES
('address', 'Agusan del Sur State University, Bunawan, Agusan del Sur'),
('phone', ''), ('email', ''), ('hours', ''),
('about', 'The Center for Agri-Food Processing and Innovation (CAFPI) of Agusan del Sur State University works on agri-food processing, research and development, product innovation, and technology commercialization, turning local agricultural resources into market-ready food products and supporting local MSMEs.');

INSERT INTO public.announcements (title, body, is_demo, created_at) VALUES
('CAFPI hosts PEEDO benchmark study visit', 'On November 4, 2026, CAFPI welcomed the Provincial Economic and Enterprise Development Office (PEEDO) of Agusan del Sur for a benchmark study and on-site visit.', false, now()),
('Demo announcement: new batch available', 'Sample text that shows how staff announcements appear on the homepage. Edit or delete it in Site Content.', true, now() - interval '1 minute'),
('Demo announcement: share your product idea', 'Sample text. Visit the Idea Wall to suggest a new CAFPI product and vote for your favorites.', true, now() - interval '2 minutes');