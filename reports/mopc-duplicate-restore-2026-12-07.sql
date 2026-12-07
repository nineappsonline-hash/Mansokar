-- MOPC duplicate-merge restoration procedure (MANUAL, only for disaster recovery).
-- Snapshot stored privately in Supabase schema mopc_maintenance.
-- Before restoring, ensure the GitHub alias-redirect deployment is rolled back,
-- and inspect the candidate archived rows. This script does not restore search RPCs.
-- Follow with reports/mopc-duplicate-seo-rollback-2026-12-07.sql if reversing SEO exclusion.
BEGIN;
SET LOCAL lock_timeout = '10s';
DO $$
BEGIN
  IF (SELECT count(*) FROM mopc_maintenance.duplicate_products_20261207
      WHERE deleted_at IS NOT NULL) <> 119
  THEN RAISE EXCEPTION 'Expected 119 deleted archives before restoration'; END IF;
END $$;
INSERT INTO public.products
SELECT (jsonb_populate_record(NULL::public.products, a.product_snapshot)).*
FROM mopc_maintenance.duplicate_products_20261207 a
WHERE a.deleted_at IS NOT NULL
ON CONFLICT (id) DO NOTHING;
INSERT INTO public.product_images (id,product_id,path,alt,position)
SELECT r.id,r.product_id,r.path,r.alt,r.position
FROM mopc_maintenance.duplicate_products_20261207 a
CROSS JOIN LATERAL jsonb_to_recordset(a.image_snapshots)
  AS r(id uuid,product_id text,path text,alt jsonb,position integer)
WHERE a.deleted_at IS NOT NULL
ON CONFLICT (id) DO NOTHING;
INSERT INTO public.product_fitments (product_id,vehicle_config_id)
SELECT r.product_id,r.vehicle_config_id
FROM mopc_maintenance.duplicate_products_20261207 a
CROSS JOIN LATERAL jsonb_to_recordset(a.fitment_snapshots)
  AS r(product_id text,vehicle_config_id text)
WHERE a.deleted_at IS NOT NULL
ON CONFLICT DO NOTHING;
UPDATE mopc_maintenance.duplicate_products_20261207
  SET deleted_at=NULL WHERE deleted_at IS NOT NULL;
DO $$
BEGIN
  IF (SELECT count(*) FROM public.products p
      JOIN mopc_maintenance.duplicate_products_20261207 a ON a.original_id=p.id)<>119
  THEN RAISE EXCEPTION 'Restoration incomplete'; END IF;
END $$;
COMMIT;
