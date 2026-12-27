BEGIN;

CREATE TABLE IF NOT EXISTS arcade_scores (
  game text NOT NULL,
  name text NOT NULL CHECK (name ~ '^[A-Z0-9_]{1,12}$'),
  score integer NOT NULL CHECK (score > 0),
  achieved_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  PRIMARY KEY (game, name)
);

ALTER TABLE arcade_scores ADD COLUMN IF NOT EXISTS social jsonb;

CREATE TABLE IF NOT EXISTS arcade_redemptions (
  run_id uuid PRIMARY KEY,
  expires_at timestamptz NOT NULL
);

CREATE INDEX IF NOT EXISTS arcade_redemptions_expiry ON arcade_redemptions (expires_at);

COMMIT;
