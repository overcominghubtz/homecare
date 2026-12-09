-- SMS automation. Every SMS the system wants to send is recorded here, even
-- while no SMS gateway is connected (status NOT_CONFIGURED), so nothing is
-- lost and the log shows what would have been sent.
-- Additive and idempotent.

CREATE TABLE IF NOT EXISTS sms_messages (
  id            TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  to_phone      TEXT NOT NULL,
  body          TEXT NOT NULL,
  kind          TEXT NOT NULL,           -- e.g. booking_received, admin_alert, followup, manual
  status        TEXT NOT NULL DEFAULT 'QUEUED'
                CHECK (status IN ('QUEUED', 'SENT', 'FAILED', 'NOT_CONFIGURED', 'SKIPPED')),
  related_type  TEXT,                    -- booking | lead
  related_id    TEXT,
  provider_ref  TEXT,
  error         TEXT,
  created_by_id TEXT REFERENCES users(id),
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  sent_at       TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS sms_messages_created_idx ON sms_messages (created_at DESC);
CREATE UNIQUE INDEX IF NOT EXISTS sms_messages_once_idx
  ON sms_messages (kind, related_id, to_phone) WHERE related_id IS NOT NULL AND kind <> 'manual';
