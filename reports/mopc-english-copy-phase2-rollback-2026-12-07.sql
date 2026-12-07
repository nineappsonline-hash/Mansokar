-- Restore the 304 curated English-copy changes made on 2026-12-07.
-- Use only after confirming the original archived snapshot is still intact.
-- This restores names, descriptions, SEO JSON and specs (including the
-- pre-change public_slug state), without touching prices, orders or images.
BEGIN;
DO $$
BEGIN
  IF (SELECT count(*) FROM mopc_maintenance.english_copy_phase2_20261207) <> 304
    THEN RAISE EXCEPTION 'Expected 304 snapshots'; END IF;
END $$;
UPDATE public.products p
SET name=a.name_before,description=a.description_before,
    seo=a.seo_before,specs=a.specs_before
FROM mopc_maintenance.english_copy_phase2_20261207 a
WHERE p.id=a.product_id;
COMMIT;
