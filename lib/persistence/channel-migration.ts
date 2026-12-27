import { readFile } from "node:fs/promises";
import type { PgliteMigration } from "./migrate";

const precondition = `SELECT pg_catalog.to_regclass('agrelli_persistence.channel_observations') IS NULL
  AND EXISTS (SELECT FROM agrelli_persistence.volume_state WHERE singleton AND schema_version = 2) AS ok`;

// Conferir o predicado inteiro na forma canônica emitida pelo PGlite fixado.
// Nome e validação não bastam para distinguir um CHECK com outra regra.
const postcondition = `SELECT EXISTS (
    SELECT FROM pg_catalog.pg_constraint
    WHERE conrelid = pg_catalog.to_regclass('agrelli_persistence.channel_observations') AND contype = 'p'
      AND pg_catalog.pg_get_constraintdef(oid) = 'PRIMARY KEY (organization_id, intermediary, account_id, external_conversation_id)'
  ) AND EXISTS (
    SELECT FROM pg_catalog.pg_constraint AS c
    JOIN pg_catalog.pg_attribute AS a ON a.attrelid = c.conrelid AND c.conkey = ARRAY[a.attnum]
    WHERE c.conrelid = pg_catalog.to_regclass('agrelli_persistence.channel_observations') AND c.contype = 'c'
      AND c.conname = 'channel_observations_channel_check' AND c.convalidated
      AND a.attname = 'channel' AND a.attnotnull AND NOT a.atthasdef AND NOT a.attisdropped
      AND pg_catalog.pg_get_expr(c.conbin, c.conrelid, false) COLLATE pg_catalog."C"
        = '(channel = ANY (ARRAY[''instagram''::text, ''whatsapp''::text, ''unknown''::text]))'
  ) AS ok`;

export async function loadChannelMigration(): Promise<PgliteMigration> {
  const sql = await readFile(new URL("./migrations/channels.sql", import.meta.url), "utf8");
  return { version: 3, sql, precondition, postcondition, digest: "c8fe6f3502d3dfb17048ce704cf3a63de8f7c486a5598dc0e2af8d55d4ee2679" };
}
