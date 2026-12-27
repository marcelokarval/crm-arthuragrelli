CREATE TABLE agrelli_persistence.work_leases (
  organization_id text NOT NULL,
  obligation_id text NOT NULL,
  message_id bigint NOT NULL UNIQUE,
  generation bigint NOT NULL DEFAULT 0 CHECK (generation >= 0),
  holder text,
  expires_at timestamptz,
  closed_at timestamptz,
  PRIMARY KEY (organization_id, obligation_id),
  CHECK ((holder IS NULL) = (expires_at IS NULL)),
  CHECK (closed_at IS NULL OR (holder IS NULL AND generation > 0)),
  CHECK (holder IS NULL OR generation > 0)
);

CREATE TABLE agrelli_persistence.work_lease_receipts (
  organization_id text NOT NULL,
  obligation_id text NOT NULL,
  actor_id text NOT NULL,
  command_key text NOT NULL,
  operation text NOT NULL,
  arguments jsonb NOT NULL,
  generation bigint NOT NULL,
  result jsonb NOT NULL,
  receipt_id uuid NOT NULL UNIQUE DEFAULT pg_catalog.gen_random_uuid(),
  PRIMARY KEY (organization_id, actor_id, command_key),
  FOREIGN KEY (organization_id, obligation_id)
    REFERENCES agrelli_persistence.work_leases (organization_id, obligation_id)
);

CREATE TABLE agrelli_persistence.work_effects (
  organization_id text NOT NULL,
  obligation_id text NOT NULL,
  generation bigint NOT NULL CHECK (generation > 0),
  target jsonb NOT NULL,
  intent_id text NOT NULL,
  receipt_id text NOT NULL,
  state text NOT NULL DEFAULT 'pending' CHECK (state IN ('pending', 'confirmed', 'not_performed')),
  evidence_ref text,
  PRIMARY KEY (organization_id, obligation_id),
  UNIQUE (organization_id, target, intent_id),
  UNIQUE (organization_id, target, receipt_id),
  FOREIGN KEY (organization_id, obligation_id)
    REFERENCES agrelli_persistence.work_leases (organization_id, obligation_id),
  CHECK ((state = 'not_performed') = (evidence_ref IS NOT NULL))
);

SELECT pgmq.create('agrelli_work');
