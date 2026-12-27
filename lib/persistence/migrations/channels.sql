CREATE TABLE agrelli_persistence.channel_observations (
  organization_id text NOT NULL CHECK (btrim(organization_id) <> ''),
  intermediary text NOT NULL CHECK (btrim(intermediary) <> ''),
  account_id text NOT NULL CHECK (btrim(account_id) <> ''),
  external_conversation_id text NOT NULL CHECK (btrim(external_conversation_id) <> ''),
  channel text NOT NULL,
  CONSTRAINT channel_observations_pkey
    PRIMARY KEY (organization_id, intermediary, account_id, external_conversation_id),
  CONSTRAINT channel_observations_channel_check CHECK (channel IN ('instagram', 'whatsapp', 'unknown'))
);
