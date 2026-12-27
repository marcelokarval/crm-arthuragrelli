import { Buffer } from "node:buffer";
import { z } from "zod";
import {
  analyticsTransaction,
  AnalyticsTransactionError,
  type AnalyticsFinalStatement,
  type AnalyticsTransactionConnection,
} from "../analytics/transaction";
import type { JourneyStorageClient } from "../analytics/fact-set-store";
import { loadJourneyConfiguration, validateJourneyConfiguration } from "../analytics/configuration";
import { ANALYTICS_TURN_LIMITS } from "@/lib/agent-engine/agent/analytics-contract";
import type { SavedViewRequestIdentity } from "./authority";
import { savedViewSchema } from "./contract";
import {
  savedViewIdSchema,
  savedViewMutationSchema,
  savedViewOperationSchema,
  savedViewReceiptSchema,
  savedViewListRequestSchema,
  savedViewListSchema,
  savedViewOperationsListSchema,
  savedViewLimitsSchema,
  savedViewGrantsListSchema,
} from "./store-contract";
const identitySchema = z.strictObject({
  organization_id: savedViewIdSchema,
  actor_id: savedViewIdSchema,
  session_id: savedViewIdSchema,
});
const same = (a: unknown, b: unknown): boolean => JSON.stringify(a) === JSON.stringify(b);
const readSql =
  "select agrelli_journey.saved_view_read_v1($1::uuid,$2::uuid,$3::text,$4::uuid,$5::integer,$6::uuid) result";
const finalSql =
  "select agrelli_journey.saved_view_final_v1($1::uuid,$2::uuid,$3::text,$4::uuid,$5::jsonb) result";
const safeCodes = new Set([
  "forbidden",
  "not_found",
  "invalid_query",
  "unavailable",
  "operation_conflict",
  "version_conflict",
  "limit_exceeded",
  "grant_expired",
]);
export interface SavedViewStoreDependencies {
  /** Same canonical request factory as AI, but no T09 issuer for human CRUD. */
  freshHuman(): Promise<SavedViewRequestIdentity>;
  connect(): Promise<AnalyticsTransactionConnection>;
  signal?: AbortSignal;
}
/** Private request-scoped store. No body field can supply its sources or identity. */
export function createSavedViewStore(deps: SavedViewStoreDependencies) {
  let origin: SavedViewRequestIdentity | undefined;
  async function guard() {
    const who = identitySchema.safeParse(await deps.freshHuman());
    if (!who.success || (origin && !same(origin, who.data))) throw new Error("forbidden");
    origin ??= who.data;
  }
  async function call(c: JourneyStorageClient, sql: string, values: unknown[]) {
    const raw = (await c.query(sql, values)).rows[0]?.result;
    if (raw === undefined) throw new Error("unavailable");
    if (Buffer.byteLength(JSON.stringify(raw), "utf8") > ANALYTICS_TURN_LIMITS.contextBytes)
      throw new Error("limit_exceeded");
    return raw;
  }
  async function transaction<T>(
    action: (
      client: JourneyStorageClient,
      scope: SavedViewRequestIdentity,
      finals: AnalyticsFinalStatement[],
    ) => Promise<T>,
  ): Promise<T> {
    const finals: AnalyticsFinalStatement[] = [];
    try {
      return await analyticsTransaction(
        {
          connect: deps.connect,
          signal: deps.signal,
          authorize: guard,
          beforeCommit: guard,
          finalStatements: finals,
        },
        (c) => action(c, origin!, finals),
      );
    } catch (error) {
      if (error instanceof AnalyticsTransactionError) throw error;
      throw new Error(
        error instanceof Error && safeCodes.has(error.message) ? error.message : "unavailable",
      );
    }
  }
  function final(
    finals: AnalyticsFinalStatement[],
    who: SavedViewRequestIdentity,
    mode: string,
    id: string | null,
    expected: unknown,
  ) {
    finals.push({
      sql: finalSql,
      values: [who.organization_id, who.actor_id, mode, id, JSON.stringify(expected)],
      accept: (out) => out.rows[0]?.result === true,
    });
  }
  async function read(
    mode: "view" | "operation" | "limits" | "absent" | "discarded",
    id: string | null,
  ) {
    return transaction(async (c, who, finals) => {
      const raw =
        mode === "discarded"
          ? await call(c, finalSql, [who.organization_id, who.actor_id, mode, id, "true"])
          : await call(c, readSql, [who.organization_id, who.actor_id, mode, id, null, null]);
      const value =
        mode === "view"
          ? savedViewSchema.parse(raw)
          : mode === "operation"
            ? savedViewOperationSchema.parse(raw)
            : mode === "limits"
              ? savedViewLimitsSchema.parse(raw)
              : z.literal(true).parse(raw);
      if (mode === "view") {
        const view = savedViewSchema.parse(value);
        if (
          view.id !== id ||
          view.organization_id !== who.organization_id ||
          view.owner_user_id !== who.actor_id
        )
          throw new Error("unavailable");
      }
      if (mode === "operation" && savedViewOperationSchema.parse(value).operation_id !== id)
        throw new Error("unavailable");
      final(finals, who, mode, id, value);
      return value;
    });
  }
  const readOperation = async (id: string) =>
    savedViewOperationSchema.parse(await read("operation", savedViewIdSchema.parse(id)));
  return {
    readOperation,
    readView: async (id: string) =>
      savedViewSchema.parse(await read("view", savedViewIdSchema.parse(id))),
    readLimits: async () => savedViewLimitsSchema.parse(await read("limits", null)),
    listGrants: async (objectId: string, raw: unknown) => {
      const id = savedViewIdSchema.parse(objectId),
        request = savedViewListRequestSchema.parse(raw);
      return transaction(async (c, who, finals) => {
        const value = savedViewGrantsListSchema.parse(
          await call(c, readSql, [
            who.organization_id,
            who.actor_id,
            "grants",
            id,
            request.limit,
            request.after,
          ]),
        );
        for (const item of value.items) {
          if (item.object_id !== id) throw new Error("unavailable");
          final(finals, who, "grant", item.grant_id, item);
        }
        return value;
      });
    },
    list: async (mode: "views" | "pending", raw: unknown) => {
      if (mode !== "views" && mode !== "pending") throw new Error("invalid_query");
      const request = savedViewListRequestSchema.parse(raw);
      return transaction(async (c, who, finals) => {
        const result = await call(c, readSql, [
          who.organization_id,
          who.actor_id,
          mode,
          null,
          request.limit,
          request.after,
        ]);
        if (mode === "views") {
          const value = savedViewListSchema.parse(result);
          for (const item of value.items) {
            if (item.organization_id !== who.organization_id || item.owner_user_id !== who.actor_id)
              throw new Error("unavailable");
            final(finals, who, "view", item.id, item);
          }
          return value;
        }
        const value = savedViewOperationsListSchema.parse(result);
        for (const item of value.items) final(finals, who, "operation", item.operation_id, item);
        return value;
      });
    },
    issue: async (raw: unknown) => {
      const content = savedViewMutationSchema.parse(raw);
      if (Buffer.byteLength(JSON.stringify(content), "utf8") > ANALYTICS_TURN_LIMITS.contextBytes)
        throw new Error("limit_exceeded");
      const issued = await transaction(async (c, who, finals) => {
        if (content.action === "create") {
          const cfg = await loadJourneyConfiguration(
            c,
            who.organization_id,
            content.definition.query.funnel_version_id,
          );
          validateJourneyConfiguration(cfg, who.organization_id, content.definition.query);
        }
        const result = savedViewOperationSchema.parse(
          await call(
            c,
            "select agrelli_journey.saved_view_issue_v1($1::uuid,$2::uuid,$3::uuid,$4::jsonb) result",
            [who.organization_id, who.actor_id, who.session_id, JSON.stringify(content)],
          ),
        );
        if (result.state !== "pending" || !same(result.content, content))
          throw new Error("unavailable");
        final(finals, who, "operation", result.operation_id, result);
        return result;
      });
      const back = await readOperation(issued.operation_id);
      if (!same(back, issued)) throw new Error("unavailable");
      return back;
    },
    commit: async (operationId: string, raw: unknown) => {
      const id = savedViewIdSchema.parse(operationId),
        content = savedViewMutationSchema.parse(raw);
      const receipt = await transaction(async (c, who, finals) => {
        const reply = z
          .strictObject({
            receipt: savedViewReceiptSchema,
            operation: savedViewOperationSchema.nullable(),
            final_mode: z.enum(["operation", "new_grant", "absent"]),
          })
          .parse(
            await call(
              c,
              "select agrelli_journey.saved_view_commit_v1($1::uuid,$2::uuid,$3::uuid,$4::uuid,$5::jsonb) result",
              [who.organization_id, who.actor_id, who.session_id, id, JSON.stringify(content)],
            ),
          );
        const result = reply.receipt;
        if (
          result.operation_id !== id ||
          result.action !== content.action ||
          (content.action !== "create" && result.object_id !== content.object_id)
        )
          throw new Error("unavailable");
        if (content.action === "delete") {
          if (reply.final_mode !== "absent" || reply.operation !== null)
            throw new Error("unavailable");
          final(finals, who, "absent", result.object_id, true);
        } else {
          if (
            !reply.operation ||
            reply.operation.operation_id !== id ||
            reply.operation.allocated_view_id !== result.object_id ||
            !same(reply.operation.content, content) ||
            !same(reply.operation.receipt, result) ||
            reply.final_mode === "absent" ||
            (reply.final_mode === "new_grant" && content.action !== "grant")
          )
            throw new Error("unavailable");
          final(finals, who, reply.final_mode, id, reply.operation);
        }
        return result;
      });
      if (content.action === "delete") await read("absent", receipt.object_id);
      else {
        const back = await readOperation(id);
        if (!same(back.receipt, receipt) || !same(back.content, content))
          throw new Error("unavailable");
      }
      if (content.action === "create") {
        const back = savedViewSchema.parse(await read("view", receipt.object_id));
        if (back.revision !== receipt.revision || !same(back.definition, content.definition))
          throw new Error("unavailable");
      }
      return receipt;
    },
    discard: async (operationId: string) => {
      const id = savedViewIdSchema.parse(operationId);
      await transaction(async (c, who, finals) => {
        z.literal(true).parse(
          await call(
            c,
            "select agrelli_journey.saved_view_discard_v1($1::uuid,$2::uuid,$3::uuid) result",
            [who.organization_id, who.actor_id, id],
          ),
        );
        final(finals, who, "discarded", id, true);
      });
      await read("discarded", id);
      return { operation_id: id, state: "discarded" as const };
    },
  };
}
