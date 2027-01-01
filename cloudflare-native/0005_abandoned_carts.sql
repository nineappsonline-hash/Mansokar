CREATE TABLE IF NOT EXISTS abandoned_carts (
  id TEXT PRIMARY KEY NOT NULL,
  user_id TEXT,
  email TEXT COLLATE NOCASE,
  consent_at TEXT,
  locale TEXT NOT NULL CHECK(locale IN ('ar','en')),
  items TEXT NOT NULL CHECK(json_valid(items)),
  subtotal INTEGER NOT NULL CHECK(subtotal>=0),
  updated_at TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active','sending','sent','failed','recovered','cleared','unsubscribed')),
  code TEXT UNIQUE,
  recovery_token TEXT UNIQUE,
  unsubscribe_token TEXT UNIQUE,
  sent_at TEXT,
  expires_at TEXT,
  order_id TEXT,
  provider_id TEXT,
  error_code TEXT
);
CREATE INDEX IF NOT EXISTS abandoned_carts_due ON abandoned_carts(status,updated_at);
CREATE INDEX IF NOT EXISTS abandoned_carts_email ON abandoned_carts(email,updated_at);
CREATE INDEX IF NOT EXISTS abandoned_carts_user ON abandoned_carts(user_id,updated_at);
CREATE TABLE IF NOT EXISTS cart_email_optouts (
  email TEXT PRIMARY KEY COLLATE NOCASE,
  created_at TEXT NOT NULL
);
