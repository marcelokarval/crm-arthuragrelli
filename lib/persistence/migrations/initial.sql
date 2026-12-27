CREATE SCHEMA agrelli_persistence;
REVOKE ALL ON SCHEMA agrelli_persistence FROM PUBLIC;

CREATE TABLE agrelli_persistence.schema_migrations (
  version integer PRIMARY KEY CHECK (version > 0),
  digest text NOT NULL CHECK (digest ~ '^[0-9a-f]{64}$'),
  applied_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE agrelli_persistence.volume_state (
  singleton boolean PRIMARY KEY DEFAULT true CHECK (singleton),
  database_id text NOT NULL CHECK (btrim(database_id) <> ''),
  schema_version integer NOT NULL CHECK (schema_version > 0)
    REFERENCES agrelli_persistence.schema_migrations (version),
  marker text NOT NULL CHECK (btrim(marker) <> '')
);
