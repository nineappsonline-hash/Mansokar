CREATE TABLE IF NOT EXISTS auth_users (id TEXT PRIMARY KEY NOT NULL, email TEXT UNIQUE COLLATE NOCASE NOT NULL, password_hash TEXT NOT NULL, email_confirmed_at TEXT, created_at TEXT NOT NULL, updated_at TEXT, disabled INTEGER NOT NULL DEFAULT 0 CHECK(disabled IN (0,1)));
CREATE TABLE IF NOT EXISTS auth_sessions (id TEXT PRIMARY KEY NOT NULL, user_id TEXT NOT NULL REFERENCES auth_users(id) ON DELETE CASCADE, token_hash TEXT UNIQUE NOT NULL, created_at TEXT NOT NULL, expires_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS auth_password_resets (token_hash TEXT PRIMARY KEY NOT NULL, user_id TEXT NOT NULL REFERENCES auth_users(id) ON DELETE CASCADE, expires_at TEXT NOT NULL, used_at TEXT);
CREATE TABLE IF NOT EXISTS native_sequences (name TEXT PRIMARY KEY,value INTEGER NOT NULL CHECK(value>=0));
CREATE TABLE IF NOT EXISTS "admin_audit_logs" (
  "id" TEXT NOT NULL DEFAULT (lower(hex(randomblob(4)))||'-'||lower(hex(randomblob(2)))||'-4'||substr(lower(hex(randomblob(2))),2)||'-'||substr('89ab',abs(random()%4)+1,1)||substr(lower(hex(randomblob(2))),2)||'-'||lower(hex(randomblob(6)))),
  "user_id" TEXT,
  "action" TEXT NOT NULL,
  "details" TEXT NOT NULL CHECK ("details" IS NULL OR json_valid("details")),
  "created_at" TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  FOREIGN KEY (user_id) REFERENCES auth_users(id),
  PRIMARY KEY (id)
);
CREATE TABLE IF NOT EXISTS "admins" (
  "user_id" TEXT NOT NULL,
  "enabled" INTEGER NOT NULL DEFAULT 1 CHECK ("enabled" IN (0,1)),
  FOREIGN KEY (user_id) REFERENCES auth_users(id),
  PRIMARY KEY (user_id)
);
CREATE TABLE IF NOT EXISTS "analytics_events" (
  "id" TEXT NOT NULL DEFAULT (lower(hex(randomblob(4)))||'-'||lower(hex(randomblob(2)))||'-4'||substr(lower(hex(randomblob(2))),2)||'-'||substr('89ab',abs(random()%4)+1,1)||substr(lower(hex(randomblob(2))),2)||'-'||lower(hex(randomblob(6)))),
  "event" TEXT NOT NULL,
  "product_id" TEXT,
  "amount" INTEGER,
  "dedupe_key" TEXT,
  "created_at" TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  "context" TEXT NOT NULL DEFAULT '{}' CHECK ("context" IS NULL OR json_valid("context")),
  CHECK ((amount >= 0)),
  CHECK ((json_type(context) = 'object')),
  CHECK ((event IN ('view_item', 'search', 'select_item', 'add_to_cart', 'begin_checkout', 'part_request', 'purchase', 'add_shipping_info', 'add_payment_info', 'vehicle_selected', 'compatibility_checked', 'compatibility_confirmed', 'part_number_searched', 'request_part_submitted'))),
  FOREIGN KEY (product_id) REFERENCES products(id),
  PRIMARY KEY (id),
  UNIQUE (dedupe_key)
);
CREATE TABLE IF NOT EXISTS "campaigns" (
  "id" TEXT NOT NULL DEFAULT (lower(hex(randomblob(4)))||'-'||lower(hex(randomblob(2)))||'-4'||substr(lower(hex(randomblob(2))),2)||'-'||substr('89ab',abs(random()%4)+1,1)||substr(lower(hex(randomblob(2))),2)||'-'||lower(hex(randomblob(6)))),
  "title" TEXT NOT NULL CHECK ("title" IS NULL OR json_valid("title")),
  "body" TEXT NOT NULL DEFAULT '{}' CHECK ("body" IS NULL OR json_valid("body")),
  "image" TEXT,
  "href" TEXT,
  "starts_at" TEXT NOT NULL,
  "ends_at" TEXT NOT NULL,
  "enabled" INTEGER NOT NULL DEFAULT 0 CHECK ("enabled" IN (0,1)),
  CHECK ((ends_at > starts_at)),
  PRIMARY KEY (id)
);
CREATE TABLE IF NOT EXISTS "categories" (
  "slug" TEXT NOT NULL,
  "name" TEXT NOT NULL CHECK ("name" IS NULL OR json_valid("name")),
  "parent_slug" TEXT,
  "sort_order" INTEGER NOT NULL DEFAULT 0,
  "description" TEXT NOT NULL DEFAULT '{}' CHECK ("description" IS NULL OR json_valid("description")),
  "seo" TEXT NOT NULL DEFAULT '{}' CHECK ("seo" IS NULL OR json_valid("seo")),
  FOREIGN KEY (parent_slug) REFERENCES categories(slug),
  PRIMARY KEY (slug)
);
CREATE TABLE IF NOT EXISTS "cms_pages" (
  "slug" TEXT NOT NULL,
  "title" TEXT NOT NULL CHECK ("title" IS NULL OR json_valid("title")),
  "body" TEXT NOT NULL CHECK ("body" IS NULL OR json_valid("body")),
  "published" INTEGER NOT NULL DEFAULT 0 CHECK ("published" IN (0,1)),
  "seo" TEXT NOT NULL DEFAULT '{}' CHECK ("seo" IS NULL OR json_valid("seo")),
  "seo_updated_at" TEXT,
  PRIMARY KEY (slug)
);
CREATE TABLE IF NOT EXISTS "contact_messages" (
  "id" TEXT NOT NULL DEFAULT (lower(hex(randomblob(4)))||'-'||lower(hex(randomblob(2)))||'-4'||substr(lower(hex(randomblob(2))),2)||'-'||substr('89ab',abs(random()%4)+1,1)||substr(lower(hex(randomblob(2))),2)||'-'||lower(hex(randomblob(6)))),
  "name" TEXT NOT NULL,
  "phone" TEXT NOT NULL,
  "email" TEXT NOT NULL,
  "body" TEXT NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'new',
  "created_at" TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  CHECK (((length(body) >= 10) AND (length(body) <= 3000))),
  CHECK (((length(email) >= 3) AND (length(email) <= 254))),
  CHECK (((length(name) >= 2) AND (length(name) <= 100))),
  CHECK (length(phone)=11 AND phone GLOB '01[0125][0-9][0-9][0-9][0-9][0-9][0-9][0-9][0-9]'),
  CHECK ((status IN ('new', 'read', 'replied', 'closed'))),
  PRIMARY KEY (id)
);
CREATE TABLE IF NOT EXISTS "coupon_redemptions" (
  "order_id" TEXT NOT NULL,
  "code" TEXT NOT NULL,
  FOREIGN KEY (code) REFERENCES coupons(code),
  FOREIGN KEY (order_id) REFERENCES orders(id),
  PRIMARY KEY (order_id)
);
CREATE TABLE IF NOT EXISTS "coupons" (
  "code" TEXT NOT NULL,
  "kind" TEXT NOT NULL,
  "amount" INTEGER NOT NULL,
  "starts_at" TEXT NOT NULL,
  "ends_at" TEXT NOT NULL,
  "max_redemptions" INTEGER NOT NULL,
  "redemptions" INTEGER NOT NULL DEFAULT 0,
  "per_customer_limit" INTEGER,
  "scope_category" TEXT,
  CHECK ((amount > 0)),
  CHECK ((ends_at > starts_at)),
  CHECK (((kind <> 'percentage') OR (amount <= 100))),
  CHECK ((kind IN ('fixed', 'percentage'))),
  CHECK ((max_redemptions > 0)),
  CHECK ((per_customer_limit > 0)),
  FOREIGN KEY (scope_category) REFERENCES categories(slug),
  PRIMARY KEY (code)
);
CREATE TABLE IF NOT EXISTS "customer_notes" (
  "id" TEXT NOT NULL DEFAULT (lower(hex(randomblob(4)))||'-'||lower(hex(randomblob(2)))||'-4'||substr(lower(hex(randomblob(2))),2)||'-'||substr('89ab',abs(random()%4)+1,1)||substr(lower(hex(randomblob(2))),2)||'-'||lower(hex(randomblob(6)))),
  "user_id" TEXT NOT NULL,
  "author" TEXT NOT NULL,
  "body" TEXT NOT NULL,
  "created_at" TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  CHECK (((length(body) >= 1) AND (length(body) <= 3000))),
  FOREIGN KEY (author) REFERENCES auth_users(id),
  FOREIGN KEY (user_id) REFERENCES auth_users(id),
  PRIMARY KEY (id)
);
CREATE TABLE IF NOT EXISTS "garage_vehicles" (
  "id" TEXT NOT NULL DEFAULT (lower(hex(randomblob(4)))||'-'||lower(hex(randomblob(2)))||'-4'||substr(lower(hex(randomblob(2))),2)||'-'||substr('89ab',abs(random()%4)+1,1)||substr(lower(hex(randomblob(2))),2)||'-'||lower(hex(randomblob(6)))),
  "user_id" TEXT NOT NULL,
  "vehicle_config_id" TEXT NOT NULL,
  "nickname" TEXT,
  "is_active" INTEGER NOT NULL DEFAULT 0 CHECK ("is_active" IN (0,1)),
  FOREIGN KEY (user_id) REFERENCES auth_users(id),
  FOREIGN KEY (vehicle_config_id) REFERENCES vehicle_configs(id),
  PRIMARY KEY (id),
  UNIQUE (user_id, vehicle_config_id)
);
CREATE TABLE IF NOT EXISTS "hero_slides" (
  "id" TEXT NOT NULL DEFAULT (lower(hex(randomblob(4)))||'-'||lower(hex(randomblob(2)))||'-4'||substr(lower(hex(randomblob(2))),2)||'-'||substr('89ab',abs(random()%4)+1,1)||substr(lower(hex(randomblob(2))),2)||'-'||lower(hex(randomblob(6)))),
  "path" TEXT NOT NULL,
  "alt" TEXT NOT NULL CHECK ("alt" IS NULL OR json_valid("alt")),
  "enabled" INTEGER NOT NULL DEFAULT 1 CHECK ("enabled" IN (0,1)),
  "position" INTEGER NOT NULL,
  "created_at" TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  CHECK (((json_type(alt) = 'object') AND ((COALESCE(length((alt ->> 'ar')), 0) >= 1) AND (COALESCE(length((alt ->> 'ar')), 0) <= 500)) AND ((COALESCE(length((alt ->> 'en')), 0) >= 1) AND (COALESCE(length((alt ->> 'en')), 0) <= 500)))),
  CHECK (length(path)>4 AND substr(path,-4)='.jpg' AND substr(path,1,length(path)-4) NOT GLOB '*[^a-f0-9-]*'),
  CHECK ((("position" >= 0) AND ("position" <= 9))),
  PRIMARY KEY (id),
  UNIQUE (path),
  UNIQUE ("position")
);
CREATE TABLE IF NOT EXISTS "manual_transfers" (
  "id" TEXT NOT NULL DEFAULT (lower(hex(randomblob(4)))||'-'||lower(hex(randomblob(2)))||'-4'||substr(lower(hex(randomblob(2))),2)||'-'||substr('89ab',abs(random()%4)+1,1)||substr(lower(hex(randomblob(2))),2)||'-'||lower(hex(randomblob(6)))),
  "order_id" TEXT NOT NULL,
  "method" TEXT NOT NULL,
  "reference" TEXT NOT NULL,
  "proof_path" TEXT,
  "amount" INTEGER NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'pending',
  "created_at" TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  CHECK ((amount > 0)),
  CHECK ((method IN ('instapay', 'wallet'))),
  CHECK ((status IN ('pending', 'verified', 'rejected'))),
  FOREIGN KEY (order_id) REFERENCES orders(id),
  PRIMARY KEY (id)
);
CREATE TABLE IF NOT EXISTS "manufacturers" (
  "name" TEXT NOT NULL,
  PRIMARY KEY (name)
);
CREATE TABLE IF NOT EXISTS "member_carts" (
  "user_id" TEXT NOT NULL,
  "items" TEXT NOT NULL DEFAULT '[]' CHECK ("items" IS NULL OR json_valid("items")),
  "updated_at" TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  FOREIGN KEY (user_id) REFERENCES auth_users(id),
  PRIMARY KEY (user_id)
);
CREATE TABLE IF NOT EXISTS "newsletter_subscribers" (
  "email" TEXT NOT NULL,
  "locale" TEXT NOT NULL,
  "subscribed_at" TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  CHECK (((length(email) >= 3) AND (length(email) <= 254))),
  CHECK ((locale IN ('ar', 'en'))),
  PRIMARY KEY (email)
);
CREATE TABLE IF NOT EXISTS "notification_outbox" (
  "id" TEXT NOT NULL DEFAULT (lower(hex(randomblob(4)))||'-'||lower(hex(randomblob(2)))||'-4'||substr(lower(hex(randomblob(2))),2)||'-'||substr('89ab',abs(random()%4)+1,1)||substr(lower(hex(randomblob(2))),2)||'-'||lower(hex(randomblob(6)))),
  "kind" TEXT NOT NULL,
  "recipient" TEXT NOT NULL,
  "locale" TEXT NOT NULL DEFAULT 'ar',
  "payload" TEXT NOT NULL CHECK ("payload" IS NULL OR json_valid("payload")),
  "status" TEXT NOT NULL DEFAULT 'pending',
  "attempts" INTEGER NOT NULL DEFAULT 0,
  "available_at" TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  "created_at" TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  "sent_at" TEXT,
  "last_error" TEXT,
  CHECK ((status IN ('pending', 'sending', 'sent', 'failed'))),
  PRIMARY KEY (id)
);
CREATE TABLE IF NOT EXISTS "order_inventory_reservations" (
  "order_id" TEXT NOT NULL,
  "product_id" TEXT NOT NULL,
  "quantity" INTEGER NOT NULL,
  "reserved_at" TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  "released_at" TEXT,
  CHECK ((quantity > 0)),
  FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
  FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE RESTRICT,
  PRIMARY KEY (order_id, product_id)
);
CREATE TABLE IF NOT EXISTS "order_items" (
  "id" TEXT NOT NULL DEFAULT (lower(hex(randomblob(4)))||'-'||lower(hex(randomblob(2)))||'-4'||substr(lower(hex(randomblob(2))),2)||'-'||substr('89ab',abs(random()%4)+1,1)||substr(lower(hex(randomblob(2))),2)||'-'||lower(hex(randomblob(6)))),
  "order_id" TEXT NOT NULL,
  "product_id" TEXT NOT NULL,
  "snapshot" TEXT NOT NULL CHECK ("snapshot" IS NULL OR json_valid("snapshot")),
  "quantity" INTEGER NOT NULL,
  "vehicle_config_id" TEXT,
  "cost_snapshot" INTEGER,
  CHECK ((cost_snapshot >= 0)),
  CHECK (((quantity >= 1) AND (quantity <= 99))),
  FOREIGN KEY (order_id) REFERENCES orders(id),
  FOREIGN KEY (product_id) REFERENCES products(id),
  FOREIGN KEY (vehicle_config_id) REFERENCES vehicle_configs(id),
  PRIMARY KEY (id)
);
CREATE TABLE IF NOT EXISTS "order_status_events" (
  "id" TEXT NOT NULL DEFAULT (lower(hex(randomblob(4)))||'-'||lower(hex(randomblob(2)))||'-4'||substr(lower(hex(randomblob(2))),2)||'-'||substr('89ab',abs(random()%4)+1,1)||substr(lower(hex(randomblob(2))),2)||'-'||lower(hex(randomblob(6)))),
  "order_id" TEXT NOT NULL,
  "status" TEXT NOT NULL,
  "created_at" TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  "note" TEXT,
  "actor" TEXT,
  FOREIGN KEY (actor) REFERENCES auth_users(id),
  FOREIGN KEY (order_id) REFERENCES orders(id),
  PRIMARY KEY (id)
);
CREATE TABLE IF NOT EXISTS "orders" (
  "id" TEXT NOT NULL DEFAULT (lower(hex(randomblob(4)))||'-'||lower(hex(randomblob(2)))||'-4'||substr(lower(hex(randomblob(2))),2)||'-'||substr('89ab',abs(random()%4)+1,1)||substr(lower(hex(randomblob(2))),2)||'-'||lower(hex(randomblob(6)))),
  "public_token" TEXT NOT NULL DEFAULT (lower(hex(randomblob(32)))),
  "idempotency_key" TEXT NOT NULL,
  "request_hash" TEXT NOT NULL,
  "user_id" TEXT,
  "customer" TEXT NOT NULL CHECK ("customer" IS NULL OR json_valid("customer")),
  "shipping" TEXT NOT NULL CHECK ("shipping" IS NULL OR json_valid("shipping")),
  "subtotal" INTEGER NOT NULL,
  "discount" INTEGER NOT NULL,
  "shipping_amount" INTEGER NOT NULL,
  "total" INTEGER NOT NULL,
  "demo" INTEGER NOT NULL CHECK ("demo" IN (0,1)),
  "status" TEXT NOT NULL DEFAULT 'pending_confirmation',
  "payment_status" TEXT NOT NULL DEFAULT 'unpaid',
  "created_at" TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  "order_number" TEXT,
  "tracking_number" TEXT,
  "carrier" TEXT,
  "staff_notes" TEXT NOT NULL DEFAULT '',
  "tax_amount" INTEGER NOT NULL DEFAULT 0,
  "payment_method" TEXT NOT NULL DEFAULT 'cod',
  "payment_reference" TEXT,
  CHECK ((payment_method IN ('cod', 'card', 'installments', 'instapay', 'wallet'))),
  CHECK ((payment_status IN ('unpaid', 'pending', 'paid', 'failed', 'refunded', 'partially_refunded'))),
  CHECK ((status IN ('pending_confirmation', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled', 'returned'))),
  CHECK ((tax_amount >= 0)),
  CHECK ((total >= 0)),
  FOREIGN KEY (user_id) REFERENCES auth_users(id),
  PRIMARY KEY (id),
  UNIQUE (idempotency_key),
  UNIQUE (order_number),
  UNIQUE (payment_reference),
  UNIQUE (public_token)
);
CREATE TABLE IF NOT EXISTS "part_requests" (
  "id" TEXT NOT NULL DEFAULT (lower(hex(randomblob(4)))||'-'||lower(hex(randomblob(2)))||'-4'||substr(lower(hex(randomblob(2))),2)||'-'||substr('89ab',abs(random()%4)+1,1)||substr(lower(hex(randomblob(2))),2)||'-'||lower(hex(randomblob(6)))),
  "user_id" TEXT,
  "contact" TEXT NOT NULL,
  "vehicle_config_id" TEXT,
  "description" TEXT NOT NULL,
  "consent" INTEGER NOT NULL CHECK ("consent" IN (0,1)),
  "status" TEXT NOT NULL DEFAULT 'pending',
  "image_path" TEXT,
  "created_at" TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  "vehicle_details" TEXT NOT NULL DEFAULT '{}' CHECK ("vehicle_details" IS NULL OR json_valid("vehicle_details")),
  "quoted_amount" INTEGER,
  "staff_notes" TEXT,
  CHECK (consent),
  CHECK ((quoted_amount >= 0)),
  CHECK ((status IN ('pending', 'quoted', 'resolved', 'closed'))),
  FOREIGN KEY (user_id) REFERENCES auth_users(id),
  FOREIGN KEY (vehicle_config_id) REFERENCES vehicle_configs(id),
  PRIMARY KEY (id)
);
CREATE TABLE IF NOT EXISTS "payment_events" (
  "provider" TEXT NOT NULL,
  "event_id" TEXT NOT NULL,
  "metadata" TEXT NOT NULL CHECK ("metadata" IS NULL OR json_valid("metadata")),
  "processed_at" TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  PRIMARY KEY (provider, event_id)
);
CREATE TABLE IF NOT EXISTS "payments" (
  "id" TEXT NOT NULL DEFAULT (lower(hex(randomblob(4)))||'-'||lower(hex(randomblob(2)))||'-4'||substr(lower(hex(randomblob(2))),2)||'-'||substr('89ab',abs(random()%4)+1,1)||substr(lower(hex(randomblob(2))),2)||'-'||lower(hex(randomblob(6)))),
  "order_id" TEXT,
  "provider" TEXT NOT NULL,
  "reference" TEXT,
  "amount" INTEGER NOT NULL,
  "status" TEXT NOT NULL,
  "idempotency_key" TEXT NOT NULL,
  "created_at" TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  CHECK ((amount >= 0)),
  FOREIGN KEY (order_id) REFERENCES orders(id),
  PRIMARY KEY (id),
  UNIQUE (idempotency_key),
  UNIQUE (reference)
);
CREATE TABLE IF NOT EXISTS "pending_uploads" (
  "token" TEXT NOT NULL DEFAULT (lower(hex(randomblob(4)))||'-'||lower(hex(randomblob(2)))||'-4'||substr(lower(hex(randomblob(2))),2)||'-'||substr('89ab',abs(random()%4)+1,1)||substr(lower(hex(randomblob(2))),2)||'-'||lower(hex(randomblob(6)))),
  "path" TEXT NOT NULL,
  "created_at" TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  "claimed" INTEGER NOT NULL DEFAULT 0 CHECK ("claimed" IN (0,1)),
  PRIMARY KEY (token),
  UNIQUE (path)
);
CREATE TABLE IF NOT EXISTS "product_fitments" (
  "product_id" TEXT NOT NULL,
  "vehicle_config_id" TEXT NOT NULL,
  FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
  FOREIGN KEY (vehicle_config_id) REFERENCES vehicle_configs(id),
  PRIMARY KEY (product_id, vehicle_config_id)
);
CREATE TABLE IF NOT EXISTS "product_images" (
  "id" TEXT NOT NULL DEFAULT (lower(hex(randomblob(4)))||'-'||lower(hex(randomblob(2)))||'-4'||substr(lower(hex(randomblob(2))),2)||'-'||substr('89ab',abs(random()%4)+1,1)||substr(lower(hex(randomblob(2))),2)||'-'||lower(hex(randomblob(6)))),
  "product_id" TEXT,
  "path" TEXT NOT NULL,
  "alt" TEXT NOT NULL CHECK ("alt" IS NULL OR json_valid("alt")),
  "position" INTEGER NOT NULL DEFAULT 0,
  FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
  PRIMARY KEY (id)
);
CREATE TABLE IF NOT EXISTS "product_inventory" (
  "product_id" TEXT NOT NULL,
  "quantity" INTEGER,
  "low_stock_threshold" INTEGER NOT NULL DEFAULT 5,
  "updated_at" TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  "updated_by" TEXT,
  CHECK ((low_stock_threshold >= 0)),
  CHECK (((quantity IS NULL) OR (quantity >= 0))),
  FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
  PRIMARY KEY (product_id)
);
CREATE TABLE IF NOT EXISTS "product_relations" (
  "product_id" TEXT NOT NULL,
  "related_id" TEXT NOT NULL,
  "kind" TEXT NOT NULL,
  CHECK ((product_id <> related_id)),
  CHECK ((kind IN ('alternative', 'together'))),
  FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
  FOREIGN KEY (related_id) REFERENCES products(id) ON DELETE CASCADE,
  PRIMARY KEY (product_id, related_id, kind)
);
CREATE TABLE IF NOT EXISTS "products" (
  "id" TEXT NOT NULL DEFAULT (lower(hex(randomblob(4)))||'-'||lower(hex(randomblob(2)))||'-4'||substr(lower(hex(randomblob(2))),2)||'-'||substr('89ab',abs(random()%4)+1,1)||substr(lower(hex(randomblob(2))),2)||'-'||lower(hex(randomblob(6)))),
  "sku" TEXT NOT NULL,
  "slug" TEXT NOT NULL,
  "name" TEXT NOT NULL CHECK ("name" IS NULL OR json_valid("name")),
  "description" TEXT NOT NULL CHECK ("description" IS NULL OR json_valid("description")),
  "manufacturer" TEXT NOT NULL,
  "category" TEXT NOT NULL,
  "family" TEXT NOT NULL,
  "type" TEXT NOT NULL,
  "price" INTEGER NOT NULL,
  "sale" INTEGER,
  "partNumber" TEXT NOT NULL,
  "demo" INTEGER NOT NULL DEFAULT 1 CHECK ("demo" IN (0,1)),
  "orderable" INTEGER NOT NULL DEFAULT 0 CHECK ("orderable" IN (0,1)),
  "status" TEXT NOT NULL,
  "specs" TEXT NOT NULL DEFAULT '{}' CHECK ("specs" IS NULL OR json_valid("specs")),
  "created_at" TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  "cost" INTEGER,
  "warranty" TEXT CHECK ("warranty" IS NULL OR json_valid("warranty")),
  "editorial" TEXT NOT NULL DEFAULT '{}' CHECK ("editorial" IS NULL OR json_valid("editorial")),
  "partNumbers" TEXT NOT NULL DEFAULT '[]' CHECK ("partNumbers" IS NULL OR json_valid("partNumbers")),
  "synonyms" TEXT NOT NULL DEFAULT '{"ar": [], "en": []}' CHECK ("synonyms" IS NULL OR json_valid("synonyms")),
  "seo" TEXT NOT NULL DEFAULT '{}' CHECK ("seo" IS NULL OR json_valid("seo")),
  "policy_refs" TEXT NOT NULL DEFAULT '[]' CHECK ("policy_refs" IS NULL OR json_valid("policy_refs")),
  "condition" TEXT NOT NULL DEFAULT 'new',
  "seo_updated_at" TEXT,
  CHECK (((sale >= 0) AND (sale < price))),
  CHECK ((condition = 'new')),
  CHECK ((cost >= 0)),
  CHECK ((price >= 0)),
  CHECK ((status IN ('draft', 'published'))),
  CHECK ((type IN ('oem', 'aftermarket'))),
  FOREIGN KEY (category) REFERENCES categories(slug),
  FOREIGN KEY (manufacturer) REFERENCES manufacturers(name),
  PRIMARY KEY (id),
  UNIQUE (sku),
  UNIQUE (slug)
);
CREATE TABLE IF NOT EXISTS "profiles" (
  "user_id" TEXT NOT NULL,
  "name" TEXT,
  "phone" TEXT,
  "locale" TEXT,
  CHECK ((locale IN ('ar', 'en'))),
  FOREIGN KEY (user_id) REFERENCES auth_users(id),
  PRIMARY KEY (user_id)
);
CREATE TABLE IF NOT EXISTS "rate_limits" (
  "key" TEXT NOT NULL,
  "count" INTEGER NOT NULL,
  "window_at" TEXT NOT NULL,
  PRIMARY KEY (key)
);
CREATE TABLE IF NOT EXISTS "refunds" (
  "id" TEXT NOT NULL DEFAULT (lower(hex(randomblob(4)))||'-'||lower(hex(randomblob(2)))||'-4'||substr(lower(hex(randomblob(2))),2)||'-'||substr('89ab',abs(random()%4)+1,1)||substr(lower(hex(randomblob(2))),2)||'-'||lower(hex(randomblob(6)))),
  "order_id" TEXT NOT NULL,
  "amount" INTEGER NOT NULL,
  "reason" TEXT NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'requested',
  "reference" TEXT,
  "idempotency_key" TEXT NOT NULL,
  "actor" TEXT NOT NULL,
  "created_at" TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  CHECK ((amount > 0)),
  CHECK ((status IN ('requested', 'processing', 'refunded', 'failed'))),
  FOREIGN KEY (actor) REFERENCES auth_users(id),
  FOREIGN KEY (order_id) REFERENCES orders(id),
  PRIMARY KEY (id),
  UNIQUE (idempotency_key),
  UNIQUE (reference)
);
CREATE TABLE IF NOT EXISTS "saved_addresses" (
  "id" TEXT NOT NULL DEFAULT (lower(hex(randomblob(4)))||'-'||lower(hex(randomblob(2)))||'-4'||substr(lower(hex(randomblob(2))),2)||'-'||substr('89ab',abs(random()%4)+1,1)||substr(lower(hex(randomblob(2))),2)||'-'||lower(hex(randomblob(6)))),
  "user_id" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "phone" TEXT NOT NULL,
  "area_id" TEXT,
  "details" TEXT NOT NULL,
  FOREIGN KEY (area_id) REFERENCES shipping_areas(id),
  FOREIGN KEY (user_id) REFERENCES auth_users(id),
  PRIMARY KEY (id)
);
CREATE TABLE IF NOT EXISTS "shipping_areas" (
  "id" TEXT NOT NULL,
  "governorate" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "enabled" INTEGER NOT NULL DEFAULT 0 CHECK ("enabled" IN (0,1)),
  "amount" INTEGER,
  "starts_at" TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  "ends_at" TEXT,
  "service_type" TEXT NOT NULL DEFAULT 'standard',
  "delivery_min_hours" INTEGER DEFAULT 48,
  "delivery_max_hours" INTEGER DEFAULT 120,
  "business_days" INTEGER NOT NULL DEFAULT 1 CHECK ("business_days" IN (0,1)),
  CHECK ((amount >= 0)),
  CHECK (((ends_at IS NULL) OR (ends_at > starts_at))),
  CHECK ((delivery_max_hours > 0)),
  CHECK ((delivery_min_hours > 0)),
  CHECK ((service_type IN ('standard', 'express'))),
  CHECK (((NOT enabled) OR (amount IS NOT NULL))),
  CHECK (((delivery_min_hours IS NULL) OR (delivery_max_hours IS NULL) OR (delivery_min_hours <= delivery_max_hours))),
  PRIMARY KEY (id)
);
CREATE TABLE IF NOT EXISTS "site_media" (
  "slot" TEXT NOT NULL,
  "path" TEXT NOT NULL,
  "alt" TEXT NOT NULL CHECK ("alt" IS NULL OR json_valid("alt")),
  CHECK (length(path)>4 AND substr(path,-4)='.jpg' AND substr(path,1,length(path)-4) NOT GLOB '*[^a-f0-9-]*'),
  CHECK (slot IN ('hero','logo') OR slot GLOB 'brand-*-photo' OR slot GLOB 'brand-*-logo' OR slot GLOB 'model-*' OR slot GLOB 'campaign-*'),
  PRIMARY KEY (slot)
);
CREATE TABLE IF NOT EXISTS "site_settings" (
  "key" TEXT NOT NULL,
  "value" TEXT NOT NULL CHECK ("value" IS NULL OR json_valid("value")),
  PRIMARY KEY (key)
);
CREATE TABLE IF NOT EXISTS "tracking_challenges" (
  "id" TEXT NOT NULL DEFAULT (lower(hex(randomblob(4)))||'-'||lower(hex(randomblob(2)))||'-4'||substr(lower(hex(randomblob(2))),2)||'-'||substr('89ab',abs(random()%4)+1,1)||substr(lower(hex(randomblob(2))),2)||'-'||lower(hex(randomblob(6)))),
  "order_id" TEXT NOT NULL,
  "code_hash" TEXT NOT NULL,
  "attempts" INTEGER NOT NULL DEFAULT 0,
  "expires_at" TEXT NOT NULL,
  "used_at" TEXT,
  FOREIGN KEY (order_id) REFERENCES orders(id),
  PRIMARY KEY (id)
);
CREATE TABLE IF NOT EXISTS "vehicle_brands" (
  "slug" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  CHECK (length(slug)>0 AND slug NOT GLOB '*[^a-z0-9-]*'),
  PRIMARY KEY (slug)
);
CREATE TABLE IF NOT EXISTS "vehicle_configs" (
  "id" TEXT NOT NULL,
  "model_id" TEXT NOT NULL,
  "year" INTEGER NOT NULL,
  "engine" TEXT NOT NULL,
  "generation_id" TEXT,
  "engine_code" TEXT,
  "engine_capacity" INTEGER,
  "body" TEXT,
  "trim" TEXT,
  "fuel_type" TEXT,
  "forced_induction" TEXT,
  "transmission" TEXT,
  CHECK ((engine_capacity > 0)),
  CHECK ((forced_induction IN ('naturally_aspirated', 'turbo', 'supercharged', 'other'))),
  CHECK ((fuel_type IN ('petrol', 'diesel', 'hybrid', 'electric', 'lpg', 'other'))),
  CHECK ((transmission IN ('manual', 'automatic', 'cvt', 'dct', 'other'))),
  CHECK (((year >= 1950) AND (year <= 2100))),
  FOREIGN KEY (generation_id) REFERENCES vehicle_generations(id),
  FOREIGN KEY (model_id) REFERENCES vehicle_models(id),
  PRIMARY KEY (id)
);
CREATE TABLE IF NOT EXISTS "vehicle_generations" (
  "id" TEXT NOT NULL,
  "model_id" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "year_start" INTEGER NOT NULL,
  "year_end" INTEGER,
  CHECK ((year_end >= year_start)),
  FOREIGN KEY (model_id) REFERENCES vehicle_models(id),
  PRIMARY KEY (id)
);
CREATE TABLE IF NOT EXISTS "vehicle_model_years" (
  "model_id" TEXT NOT NULL,
  "year" INTEGER NOT NULL,
  CHECK (((year >= 1950) AND (year <= 2100))),
  FOREIGN KEY (model_id) REFERENCES vehicle_models(id) ON DELETE CASCADE,
  PRIMARY KEY (model_id, year)
);
CREATE TABLE IF NOT EXISTS "vehicle_models" (
  "id" TEXT NOT NULL,
  "brand" TEXT NOT NULL,
  "slug" TEXT NOT NULL,
  "name" TEXT NOT NULL CHECK ("name" IS NULL OR json_valid("name")),
  "image" TEXT,
  "sort_order" INTEGER NOT NULL DEFAULT 0,
  "seo_updated_at" TEXT,
  FOREIGN KEY (brand) REFERENCES vehicle_brands(slug),
  PRIMARY KEY (id),
  UNIQUE (brand, slug)
);
CREATE INDEX IF NOT EXISTS analytics_event_date_idx ON analytics_events (event, created_at);
CREATE INDEX IF NOT EXISTS campaigns_schedule_idx ON campaigns (starts_at, ends_at) WHERE enabled;
CREATE INDEX IF NOT EXISTS categories_parent_sort_idx ON categories (parent_slug, sort_order, slug);
CREATE INDEX IF NOT EXISTS contact_messages_date_idx ON contact_messages (created_at DESC);
CREATE INDEX IF NOT EXISTS customer_notes_user_date_idx ON customer_notes (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS garage_user_idx ON garage_vehicles (user_id);
CREATE UNIQUE INDEX IF NOT EXISTS one_active_garage ON garage_vehicles (user_id) WHERE is_active;
CREATE INDEX IF NOT EXISTS hero_slides_position_idx ON hero_slides ("position", id) WHERE enabled;
CREATE INDEX IF NOT EXISTS outbox_pending_idx ON notification_outbox (available_at) WHERE (status IN ('pending', 'sending'));
CREATE INDEX IF NOT EXISTS order_inventory_reservations_active_idx ON order_inventory_reservations (order_id) WHERE (released_at IS NULL);
CREATE INDEX IF NOT EXISTS items_order_idx ON order_items (order_id);
CREATE INDEX IF NOT EXISTS status_events_order_idx ON order_status_events (order_id, created_at);
CREATE INDEX IF NOT EXISTS orders_date_idx ON orders (created_at);
CREATE INDEX IF NOT EXISTS orders_reporting_idx ON orders (created_at, id) WHERE (NOT demo);
CREATE INDEX IF NOT EXISTS orders_user_idx ON orders (user_id, created_at);
CREATE INDEX IF NOT EXISTS requests_date_idx ON part_requests (created_at);
CREATE INDEX IF NOT EXISTS requests_user_idx ON part_requests (user_id);
CREATE INDEX IF NOT EXISTS fitment_vehicle_idx ON product_fitments (vehicle_config_id, product_id);
CREATE INDEX IF NOT EXISTS product_inventory_low_stock_idx ON product_inventory (quantity) WHERE (quantity IS NOT NULL);
CREATE INDEX IF NOT EXISTS refunds_order_idx ON refunds (order_id);
CREATE INDEX IF NOT EXISTS addresses_user_idx ON saved_addresses (user_id);
CREATE UNIQUE INDEX IF NOT EXISTS configs_exact_unique ON vehicle_configs (model_id, year, engine, COALESCE(engine_code, ''), COALESCE(body, ''), COALESCE("trim", ''), COALESCE(generation_id, ''), COALESCE(fuel_type, ''), COALESCE(forced_induction, ''), COALESCE(transmission, ''));
CREATE INDEX IF NOT EXISTS vehicle_generation_lookup_idx ON vehicle_configs (generation_id) WHERE (generation_id IS NOT NULL);
CREATE INDEX IF NOT EXISTS product_images_product_position ON product_images(product_id,position);
CREATE INDEX IF NOT EXISTS products_status_category ON products(status,category);
CREATE INDEX IF NOT EXISTS products_status_manufacturer ON products(status,manufacturer);
CREATE INDEX IF NOT EXISTS auth_sessions_user_expiry ON auth_sessions(user_id,expires_at);
