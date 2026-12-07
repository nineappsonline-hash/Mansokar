-- MOPC curated English copy rollback (apply only if the 2026-12-07 archived
-- translation batch needs reversal). Restores ONLY three JSONB columns, without
-- changing current prices, product IDs, fitments, photos or order records.
BEGIN;
DO $$
BEGIN
  IF (SELECT count(*) FROM mopc_maintenance.english_copy_20261207) <> 193 THEN
    RAISE EXCEPTION 'Expected 193 backed-up English copy records';
  END IF;
END $$;
UPDATE public.products p
SET name = a.name_before,
    description = a.description_before,
    seo = a.seo_before
FROM mopc_maintenance.english_copy_20261207 a
WHERE p.id=a.product_id;
COMMIT;
