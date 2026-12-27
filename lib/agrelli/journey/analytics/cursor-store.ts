import { createHash, randomBytes } from "node:crypto";
import { z } from "zod";
import { analyticsTimestampSchema } from "./contract";
import {
  journeyStorageTransaction,
  type JourneyStorageDependencies,
  type JourneyTransactionRetention,
} from "./run-store";
import type { JourneyStorageClient } from "./fact-set-store";
const digest = z.string().regex(/^[a-f0-9]{64}$/);
export const journeyCursorBindingSchema = z
  .strictObject({
    run_id: z.uuid(),
    fact_set_id: z.uuid(),
    fact_digest: digest,
    result_digest: digest,
    view: z.enum(["episodes", "episode_facts"]),
    selection_digest: digest,
    episode_id: z.uuid().nullable(),
    ordering_version: z.literal("journey.keyset.v1"),
    limit: z.number().int().min(1).max(100),
  })
  .refine(
    (b) => (b.view === "episodes" ? b.episode_id === null : b.episode_id !== null),
    "cursor_episode_scope",
  );
export type JourneyCursorBinding = z.infer<typeof journeyCursorBindingSchema>;
const lastKey = z
  .array(z.union([z.string().max(512), z.number().int().safe(), z.null()]))
  .min(1)
  .max(12);
const hash = (value: string) => createHash("sha256").update(value).digest("hex");
/** Internal server seam: caller owns authorization, org and the dedicated RR transaction. */
export async function createJourneyCursorInTransaction(
  client: JourneyStorageClient,
  org: string,
  binding: JourneyCursorBinding,
  key: unknown,
  retention: JourneyTransactionRetention,
) {
  const b = journeyCursorBindingSchema.parse(binding),
    k = lastKey.parse(key),
    handle = randomBytes(32).toString("base64url");
  const r = await client.query(
    "select agrelli_journey.create_cursor_v1($1::uuid,$2::text,$3::jsonb,$4::jsonb) result",
    [org, hash(handle), JSON.stringify(b), JSON.stringify(k)],
  );
  const out = z.strictObject({ expires_at: analyticsTimestampSchema }).parse(r.rows[0]?.result);
  retention.retainCursor(handle, b);
  return { cursor: handle, expires_at: out.expires_at };
}
/** Internal server seam; never starts/commits a nested transaction. */
export async function readJourneyCursorInTransaction(
  client: JourneyStorageClient,
  org: string,
  handle: string,
  binding: JourneyCursorBinding,
  retention: JourneyTransactionRetention,
) {
  if (!/^[a-zA-Z0-9_-]{43}$/.test(handle)) throw new Error("invalid_cursor");
  const b = journeyCursorBindingSchema.parse(binding);
  const r = await client.query(
    "select agrelli_journey.read_cursor_v1($1::uuid,$2::text,$3::jsonb) result",
    [org, hash(handle), JSON.stringify(b)],
  );
  retention.retainCursor(handle, b);
  return z
    .strictObject({ last_key: lastKey, expires_at: analyticsTimestampSchema })
    .parse(r.rows[0]?.result);
}
/** Cursor is a locator, never an authorization grant. Only its hash is stored. */
export async function createJourneyCursor(
  binding: JourneyCursorBinding,
  key: unknown,
  dependencies: JourneyStorageDependencies,
) {
  return journeyStorageTransaction(dependencies, (client, org, retention) =>
    createJourneyCursorInTransaction(client, org, binding, key, retention),
  );
}
export async function readJourneyCursor(
  handle: string,
  binding: JourneyCursorBinding,
  dependencies: JourneyStorageDependencies,
) {
  return journeyStorageTransaction(dependencies, (client, org, retention) =>
    readJourneyCursorInTransaction(client, org, handle, binding, retention),
  );
}
