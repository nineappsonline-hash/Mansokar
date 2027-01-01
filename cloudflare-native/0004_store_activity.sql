-- Only aggregate event counts; no browser identifiers, IP addresses or search text.
CREATE TABLE IF NOT EXISTS store_activity_daily (
  day TEXT NOT NULL,
  event TEXT NOT NULL,
  source TEXT NOT NULL CHECK(source IN ('organic','ai_referral','referral','direct','unknown')),
  locale TEXT NOT NULL CHECK(locale IN ('ar','en')),
  page TEXT NOT NULL,
  count INTEGER NOT NULL DEFAULT 0 CHECK(count>=0),
  PRIMARY KEY(day,event,source,locale,page)
);
