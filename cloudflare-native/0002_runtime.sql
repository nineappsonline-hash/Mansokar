CREATE TABLE IF NOT EXISTS native_tx_guard (
  key TEXT PRIMARY KEY NOT NULL,
  ok INTEGER NOT NULL CHECK(ok=1)
);
CREATE TABLE IF NOT EXISTS native_media_manifest (
  source_type TEXT NOT NULL CHECK(source_type IN ('remote','supabase')),
  source_bucket TEXT NOT NULL, source_path TEXT NOT NULL,
  dest_bucket TEXT NOT NULL CHECK(dest_bucket IN ('catalog','private')),
  dest_key TEXT NOT NULL, expected_size INTEGER, size INTEGER, checksum TEXT,
  state TEXT NOT NULL DEFAULT 'pending' CHECK(state IN ('pending','copied','failed')),
  error_code TEXT, PRIMARY KEY(dest_bucket,dest_key)
);
CREATE INDEX IF NOT EXISTS native_media_manifest_state ON native_media_manifest(state,dest_bucket,dest_key);
INSERT INTO native_sequences(name,value)
SELECT 'order_number',coalesce(max(CAST(substr(order_number,-7) AS INTEGER)),0) FROM orders WHERE 1
ON CONFLICT(name) DO UPDATE SET value=max(native_sequences.value,excluded.value);
CREATE TRIGGER IF NOT EXISTS native_reserve_inventory AFTER UPDATE OF status ON orders
WHEN OLD.status='pending_confirmation' AND NEW.status='confirmed' AND NEW.demo=0
BEGIN
 SELECT CASE WHEN EXISTS(SELECT 1 FROM order_items oi
   JOIN product_inventory pi ON pi.product_id=oi.product_id
   WHERE oi.order_id=NEW.id AND pi.quantity IS NOT NULL
   GROUP BY oi.product_id HAVING sum(oi.quantity)>max(pi.quantity))
 THEN RAISE(ABORT,'Insufficient counted inventory') END;
 INSERT INTO order_inventory_reservations(order_id,product_id,quantity)
 SELECT NEW.id,oi.product_id,sum(oi.quantity) FROM order_items oi
 JOIN product_inventory pi ON pi.product_id=oi.product_id AND pi.quantity IS NOT NULL
 WHERE oi.order_id=NEW.id GROUP BY oi.product_id;
 UPDATE product_inventory SET quantity=quantity-(SELECT quantity FROM order_inventory_reservations r WHERE r.order_id=NEW.id AND r.product_id=product_inventory.product_id),
 updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now')
 WHERE product_id IN (SELECT product_id FROM order_inventory_reservations WHERE order_id=NEW.id);
END;
CREATE TRIGGER IF NOT EXISTS native_release_inventory AFTER UPDATE OF status ON orders
WHEN OLD.status<>NEW.status AND NEW.status='cancelled' AND NEW.demo=0
BEGIN
 SELECT CASE WHEN EXISTS(SELECT 1 FROM order_inventory_reservations r LEFT JOIN product_inventory pi ON pi.product_id=r.product_id
 WHERE r.order_id=NEW.id AND r.released_at IS NULL AND (pi.product_id IS NULL OR pi.quantity IS NULL))
 THEN RAISE(ABORT,'Counted inventory record missing for reserved product') END;
 UPDATE product_inventory SET quantity=quantity+(SELECT quantity FROM order_inventory_reservations r WHERE r.order_id=NEW.id AND r.product_id=product_inventory.product_id AND r.released_at IS NULL),
 updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now')
 WHERE product_id IN (SELECT product_id FROM order_inventory_reservations WHERE order_id=NEW.id AND released_at IS NULL);
 UPDATE order_inventory_reservations SET released_at=strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE order_id=NEW.id AND released_at IS NULL;
END;
CREATE TABLE IF NOT EXISTS native_auth_verifications (
  token_hash TEXT PRIMARY KEY NOT NULL, user_id TEXT NOT NULL REFERENCES auth_users(id) ON DELETE CASCADE,
  pending_password_hash TEXT NOT NULL, expires_at TEXT NOT NULL, used_at TEXT
);
CREATE TABLE IF NOT EXISTS native_payment_sessions (
  order_id TEXT PRIMARY KEY NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  reference TEXT UNIQUE NOT NULL, state TEXT NOT NULL CHECK(state IN ('starting','ready','unknown')),
  checkout_url TEXT, updated_at TEXT NOT NULL,
  error_code TEXT
);
