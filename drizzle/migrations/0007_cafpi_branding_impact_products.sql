-- CAFPI real-world alignment: impact figures (staff-editable), two priority-commodity products, official staff titles.

-- 1) Impact figures shown on the public Impact page (staff edit them in Site Content)
INSERT INTO public.site_settings (key, value) VALUES
('impact_farmers', '150'), ('impact_msme', '12'), ('impact_raw_kg', '5000'), ('impact_innovations', '7')
ON CONFLICT (key) DO NOTHING;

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
  FOREACH k IN ARRAY ARRAY['impact_farmers','impact_msme','impact_raw_kg','impact_innovations'] LOOP
    IF p ? k THEN
      v := trim(COALESCE(p->>k, ''));
      IF v !~ '^[0-9]{1,9}$' THEN RAISE EXCEPTION 'Impact figures must be whole numbers (0 or more)'; END IF;
      INSERT INTO public.site_settings(key, value) VALUES (k, v::bigint::text) ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value;
    END IF;
  END LOOP;
  PERFORM public._log('SITE_CONTENT_EDITED', 'Homepage details');
END $$;

-- 2) Priority commodities from CAFPI's exploratory study (SAMPLE prices and stock)
INSERT INTO public.products(name, description, price, shelf_life_days, image_url, category, status, stock, source_material, source_location, featured, gallery, farmer_source, preorder_goal)
SELECT 'Kaong Jam', 'Sweet jam made from kaong (sugar palm fruit), a priority commodity in CAFPI''s exploratory study. 250g jar. Pilot batch. (SAMPLE DATA)', 120, 180,
  '/__l5e/assets-v1/7b4df063-43a5-4c16-99bd-86e1a28d6068/product-kaong-jam.jpg', 'Preserves', 'PILOT', 0,
  'Kaong (sugar palm fruit)', 'Agusan del Sur kaong gatherers', false, '{}', 'Agusan del Sur kaong gatherers', 100
WHERE NOT EXISTS (SELECT 1 FROM public.products WHERE name = 'Kaong Jam');

INSERT INTO public.products(name, description, price, shelf_life_days, image_url, category, status, stock, source_material, source_location, featured, gallery, farmer_source, preorder_goal)
SELECT 'Calamansi Concentrate', 'Ready-to-mix calamansi juice concentrate from locally grown calamansi. Mix 1 part with 4 parts water. 350 mL bottle. (SAMPLE DATA)', 95, 180,
  '/__l5e/assets-v1/cfba06a1-1bc7-42b4-9080-4d662782ebeb/product-calamansi-concentrate.jpg', 'Beverages', 'MARKET_READY', 25,
  'Calamansi', 'Local calamansi farmers, Agusan del Sur', false, '{}', 'Local calamansi farmers, Agusan del Sur', 100
WHERE NOT EXISTS (SELECT 1 FROM public.products WHERE name = 'Calamansi Concentrate');

-- 3) Official CAFPI titles for the sample staff accounts (login emails unchanged)
UPDATE public.profiles SET name = 'CAFPI Director' WHERE email = 'admin@adssu.edu.ph';
UPDATE public.profiles SET name = 'Manufacturing & Production Staff' WHERE email = 'prod@adssu.edu.ph';
UPDATE public.profiles SET name = 'Research Assistant' WHERE email = 'staff@adssu.edu.ph';
