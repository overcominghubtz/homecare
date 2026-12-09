-- Website analytics: events sent by the public website (through its
-- Netlify function) so visits, clicks and booking requests can be seen in
-- Marketing → Website. No personal data: visitor_id and session_id are
-- random ids made in the visitor's browser.

CREATE TABLE IF NOT EXISTS website_events (
  id            BIGSERIAL PRIMARY KEY,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  visitor_id    TEXT,
  session_id    TEXT,
  type          TEXT NOT NULL CHECK (type IN ('pageview', 'click', 'booking', 'scroll')),
  path          TEXT,
  label         TEXT,
  referrer      TEXT,
  utm_source    TEXT,
  utm_medium    TEXT,
  utm_campaign  TEXT,
  device        TEXT,
  lang          TEXT,
  country       TEXT
);

CREATE INDEX IF NOT EXISTS website_events_created_idx ON website_events (created_at);
CREATE INDEX IF NOT EXISTS website_events_type_created_idx ON website_events (type, created_at);
