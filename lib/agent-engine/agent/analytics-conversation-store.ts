import {
  analyticsTransaction,
  AnalyticsTransactionError,
  type AnalyticsFinalStatement,
} from "@/lib/agrelli/journey/analytics/transaction";
import { Buffer } from "node:buffer";
import { z } from "zod";
import type { JourneyStorageDependencies } from "@/lib/agrelli/journey/analytics/run-store";
import type { JourneyStorageClient } from "@/lib/agrelli/journey/analytics/fact-set-store";
import { analyticsTimestampSchema } from "@/lib/agrelli/journey/analytics/contract";
import {
  ANALYTICS_TURN_LIMITS,
  analyticsStoredConversationSchema,
  analyticsStoredTurnSchema,
} from "./analytics-contract";
import type { AnalyticsConversationScope, AnalyticsConversationStore } from "./analytics-turn";

const id = z.uuid().toLowerCase();
const principalSchema = z.strictObject({ organization_id: id, actor_id: id });
const scopeSchema = principalSchema.extend({ context_run_id: id });
const receiptSchema = z.strictObject({
  turn_id: id,
  revision: z.number().int().positive().max(Number.MAX_SAFE_INTEGER),
});
const issuedSchema = z.strictObject({
  turn_id: id,
  context_run_id: id,
  expires_at: analyticsTimestampSchema,
});
export type AnalyticsTurnIssuance = z.infer<typeof issuedSchema>;
export interface AnalyticsConversationStoreDependencies {
  storage: JourneyStorageDependencies;
  /** Request-bound authenticated identity; UUID supplied by a caller is not identity. */
  principal(): Promise<{ organization_id: string; actor_id: string } | null>;
}
export interface DurableAnalyticsConversationStore extends AnalyticsConversationStore {
  issueTurn(contextRunId: string): Promise<AnalyticsTurnIssuance>;
  /** Channel must call on retry before invoking the core/provider. Never reissues. */
  readIssuedTurn(contextRunId: string, turnId: string): Promise<AnalyticsTurnIssuance>;
}
const allowed = new Set([
  "invalid_query",
  "forbidden",
  "not_found",
  "run_expired",
  "unavailable",
  "conversation_conflict",
  "limit_exceeded",
]);
const safeError = (error: unknown) =>
  error instanceof AnalyticsTransactionError
    ? error
    : new Error(
        error instanceof Error && allowed.has(error.message) ? error.message : "unavailable",
      );
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
function bounded(value: unknown) {
  if (Buffer.byteLength(JSON.stringify(value), "utf8") > ANALYTICS_TURN_LIMITS.contextBytes)
    throw new Error("limit_exceeded");
}

/** Internal adapter for the trusted channel. It does not authenticate SQL UUID arguments. */
export async function createAnalyticsConversationStore(
  dependencies: AnalyticsConversationStoreDependencies,
): Promise<DurableAnalyticsConversationStore> {
  let origin: z.infer<typeof principalSchema> | undefined;
  async function guard(expected?: AnalyticsConversationScope) {
    const current = principalSchema.safeParse(await dependencies.principal());
    const authorized = await dependencies.storage.authorize();
    if (
      !current.success ||
      authorized?.organization_id.toLowerCase() !== current.data.organization_id
    )
      throw new Error("forbidden");
    if (origin && !same(current.data, origin)) throw new Error("forbidden");
    origin ??= current.data;
    if (
      expected &&
      (expected.organization_id !== origin.organization_id || expected.actor_id !== origin.actor_id)
    )
      throw new Error("forbidden");
  }
  function scope(input: AnalyticsConversationScope) {
    const result = scopeSchema.safeParse(input);
    if (!result.success) throw new Error("invalid_query");
    if (
      origin &&
      (result.data.organization_id !== origin.organization_id ||
        result.data.actor_id !== origin.actor_id)
    )
      throw new Error("forbidden");
    return result.data;
  }
  // Shared bounded lifecycle; the actor guard and semantic gate remain B-owned.
  async function transaction<T>(
    contextRunId: string,
    action: (client: JourneyStorageClient) => Promise<T>,
    expected?: AnalyticsConversationScope,
  ): Promise<T> {
    const finalStatements: AnalyticsFinalStatement[] = [];
    try {
      return await analyticsTransaction(
        {
          connect: dependencies.storage.connect,
          signal: dependencies.storage.signal,
          authorize: () => guard(expected),
          beforeCommit: () => guard(expected),
          finalStatements,
        },
        async (client) => {
          finalStatements.push({
            sql: "select agrelli_journey.check_conversation_live_v1($1::uuid,$2::uuid,$3::uuid) result",
            values: [origin!.organization_id, origin!.actor_id, contextRunId],
            accept: (result) => result.rows.length === 1 && result.rows[0]?.result === true,
          });
          return action(client);
        },
      );
    } catch (error) {
      throw safeError(error);
    }
  }
  async function call(client: JourneyStorageClient, sql: string, values: unknown[]) {
    const result = await client.query(sql, values);
    if (result.rows.length !== 1) throw new Error("unavailable");
    return result.rows[0]?.result;
  }
  const load: AnalyticsConversationStore["load"] = async (input) => {
    const s = scope(input);
    return transaction(
      s.context_run_id,
      async (client) => {
        const raw = await call(
          client,
          "select agrelli_journey.load_conversation_v1($1::uuid,$2::uuid,$3::uuid) result",
          [s.organization_id, s.actor_id, s.context_run_id],
        );
        bounded(raw);
        const history = analyticsStoredConversationSchema.parse(raw);
        if (
          history.organization_id !== s.organization_id ||
          history.actor_id !== s.actor_id ||
          history.context_run_id !== s.context_run_id
        )
          throw new Error("unavailable");
        return history;
      },
      s,
    );
  };
  async function issuance(context: string, turn?: string) {
    const contextId = id.safeParse(context),
      turnId = turn === undefined ? null : id.safeParse(turn);
    if (!contextId.success || (turnId && !turnId.success)) throw new Error("invalid_query");
    return transaction(contextId.data, async (client) => {
      const values: unknown[] = [origin!.organization_id, origin!.actor_id, contextId.data];
      if (turnId?.success) values.push(turnId.data);
      const raw = await call(
        client,
        turnId
          ? "select agrelli_journey.read_conversation_issuance_v1($1::uuid,$2::uuid,$3::uuid,$4::uuid) result"
          : "select agrelli_journey.issue_conversation_turn_v1($1::uuid,$2::uuid,$3::uuid) result",
        values,
      );
      const result = issuedSchema.parse(raw);
      if (
        result.context_run_id !== contextId.data ||
        (turnId?.success && result.turn_id !== turnId.data)
      )
        throw new Error("unavailable");
      return result;
    });
  }
  return {
    load,
    issueTurn: async (context) => {
      const issued = await issuance(context);
      return issuance(context, issued.turn_id);
    },
    readIssuedTurn: (context, turn) => issuance(context, turn),
    append: async (input, rawTurn, revision) => {
      const s = scope(input),
        turn = analyticsStoredTurnSchema.safeParse(rawTurn);
      if (
        !turn.success ||
        turn.data.context_run_id !== s.context_run_id ||
        !Number.isSafeInteger(revision) ||
        revision < 0
      )
        throw new Error("invalid_query");
      bounded(turn.data);
      const receipt = await transaction(
        s.context_run_id,
        async (client) => {
          const result = receiptSchema.parse(
            await call(
              client,
              "select agrelli_journey.append_conversation_turn_v1($1::uuid,$2::uuid,$3::uuid,$4::jsonb,$5::bigint) result",
              [
                s.organization_id,
                s.actor_id,
                s.context_run_id,
                JSON.stringify(turn.data),
                revision,
              ],
            ),
          );
          if (result.turn_id !== turn.data.turn_id) throw new Error("unavailable");
          return result;
        },
        s,
      );
      // A committed response alone is not readback. Reauthorize on a fresh transaction.
      const readback = analyticsStoredConversationSchema.parse(await load(s));
      const stored = readback.turns.find((t) => t.turn_id === turn.data.turn_id);
      if (readback.revision < receipt.revision || !stored || !same(stored, turn.data))
        throw new Error("unavailable");
      return receipt;
    },
  };
}
