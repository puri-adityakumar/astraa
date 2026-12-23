BEGIN;

CREATE SCHEMA IF NOT EXISTS growth;
CREATE TABLE IF NOT EXISTS growth.snapshot (
  singleton boolean PRIMARY KEY DEFAULT true CHECK (singleton),
  payload jsonb NOT NULL CHECK (jsonb_typeof(payload) = 'object')
);

REVOKE ALL ON SCHEMA growth FROM PUBLIC, arcade_runtime;
REVOKE ALL ON growth.snapshot FROM PUBLIC, arcade_runtime;
GRANT USAGE ON SCHEMA growth TO arcade_runtime;
GRANT SELECT ON growth.snapshot TO arcade_runtime;

COMMIT;
