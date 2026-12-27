import { readFile } from "node:fs/promises";
import type { PGliteInterface, Transaction } from "@electric-sql/pglite";
import { z } from "zod";
import type { CapabilityResult, CapabilityTarget, ReconciliationRequest, ReconciliationResult } from "../integrations/core/contracts";
import type { DataPort, DataResult, RequestContext } from "./contracts/database";
import { DataServiceError } from "./contracts/errors";
import type { PgliteMigration } from "./migrate";

const queue = "agrelli_work";
const precondition = `SELECT pg_catalog.to_regclass('agrelli_persistence.work_leases') IS NULL
  AND pg_catalog.to_regclass('agrelli_persistence.work_lease_receipts') IS NULL
  AND pg_catalog.to_regclass('agrelli_persistence.work_effects') IS NULL
  AND pg_catalog.to_regclass('pgmq.q_agrelli_work') IS NULL
  AND pg_catalog.to_regclass('pgmq.a_agrelli_work') IS NULL
  AND NOT EXISTS (SELECT FROM pgmq.meta WHERE queue_name = 'agrelli_work') AS ok`;
const postcondition = `SELECT pg_catalog.to_regclass('agrelli_persistence.work_leases') IS NOT NULL
  AND pg_catalog.to_regclass('agrelli_persistence.work_lease_receipts') IS NOT NULL
  AND pg_catalog.to_regclass('agrelli_persistence.work_effects') IS NOT NULL
  AND pg_catalog.to_regclass('pgmq.q_agrelli_work') IS NOT NULL
  AND pg_catalog.to_regclass('pgmq.a_agrelli_work') IS NOT NULL
  AND EXISTS (SELECT FROM pgmq.meta WHERE queue_name = 'agrelli_work' AND NOT is_partitioned AND NOT is_unlogged) AS ok`;

export async function loadLeaseMigration(): Promise<PgliteMigration> {
  const sql = await readFile(new URL("./migrations/leases.sql", import.meta.url), "utf8");
  return { version: 2, sql, precondition, postcondition, digest: "6573dc63fde07db996e194ab2f4a2cea614d15f51103d668463868510b3f8e06" };
}

const reference = z.string().regex(/^[A-Za-z0-9][A-Za-z0-9._:/-]{0,255}$/);
const obligation = z.strictObject({ obligation: reference });
const generation = z.string().regex(/^[1-9][0-9]{0,18}$/)
  .refine((value) => value.length < 19 || value <= "9223372036854775807");
const durationMs = z.number().int().positive().max(2_147_483_647);
const fenced = obligation.extend({ generation });
const mutation = <Schema extends z.ZodObject>(input: Schema) => ({ kind: "mutation" as const, input });

export const leaseOperations = {
  "lease.enqueue": mutation(obligation),
  "lease.acquire": mutation(obligation.extend({ durationMs })),
  "lease.renew": mutation(fenced.extend({ durationMs })),
  "lease.complete": mutation(fenced),
  "lease.beginEffect": mutation(fenced.extend({ intentId: reference, receiptId: reference })),
  "lease.reconcile": mutation(obligation),
};

type LeaseOperation = keyof typeof leaseOperations;
type LeaseInput = z.output<(typeof leaseOperations)[LeaseOperation]["input"]>;
type LeaseOptions = Readonly<{
  // Decisões do bind confiável; nunca fornecidas pelo corpo da operação.
  authorize: (context: RequestContext, operation: LeaseOperation, obligation: string) => boolean;
  effectTarget: (context: RequestContext, obligation: string) => CapabilityTarget | undefined;
  reconcile: (target: CapabilityTarget, input: ReconciliationRequest) => Promise<CapabilityResult<ReconciliationResult>>;
  signal?: (context: RequestContext) => AbortSignal | undefined;
}>;
type Lease = { generation: string; message_id: string; expires_at: string };
type Receipt = { obligation_id: string; operation: LeaseOperation; same_arguments: boolean; generation: string;
  result: unknown; receipt_id: string };
type Effect = { generation: string; target: CapabilityTarget; intent_id: string; receipt_id: string;
  state: "pending" | "confirmed" | "not_performed"; evidence_ref: string | null };
type LeaseTransaction = Pick<Transaction, "query">;

const setContext = `SELECT pg_catalog.set_config('agrelli.actor_id', $1, true),
  pg_catalog.set_config('agrelli.organization_id', $2, true), pg_catalog.set_config('agrelli.operation', $3, true),
  pg_catalog.set_config('search_path', 'pg_catalog, pg_temp', true)`;
const validLease = `organization_id = $1 AND obligation_id = $2 AND holder = $3 AND generation = $4::bigint
  AND closed_at IS NULL AND expires_at > clock_timestamp()`;
const leaseResult = `generation::text, message_id::text,
  to_char(expires_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') AS expires_at`;

class LeaseCancelled extends Error {}

function commandReceipt(tx: LeaseTransaction, context: RequestContext, key: string, args: string | null) {
  return tx.query<Receipt>(`SELECT obligation_id, operation, arguments = $4::jsonb AS same_arguments,
    generation::text, result, receipt_id::text FROM agrelli_persistence.work_lease_receipts
    WHERE organization_id = $1 AND actor_id = $2 AND command_key = $3`,
  [context.organizationId, context.actorId, key, args]);
}

function readEffect(tx: LeaseTransaction, org: string, id: string) {
  return tx.query<Effect>(`SELECT generation::text, target, intent_id, receipt_id, state, evidence_ref
    FROM agrelli_persistence.work_effects WHERE organization_id = $1 AND obligation_id = $2`, [org, id]);
}

async function setVisibility(tx: LeaseTransaction, lease: Lease, org: string, id: string) {
  const { rows } = await tx.query<{ exact: boolean }>(`SELECT vt = $3::timestamptz AND message =
    jsonb_build_object('organization', $4::text, 'obligation', $5::text) AS exact
    FROM pgmq.set_vt($1, $2::bigint, $3::timestamptz)`, [queue, lease.message_id, lease.expires_at, org, id]);
  if (rows.length !== 1 || rows[0]?.exact !== true) throw new DataServiceError("unavailable");
}

function isOperation(operation: string): operation is LeaseOperation {
  return Object.hasOwn(leaseOperations, operation);
}

export function bindWorkLeases(db: Pick<PGliteInterface, "transaction">, options: LeaseOptions): Pick<DataPort, "execute" | "lookupReceipt"> {
  async function scoped<T>(context: RequestContext, operation: string, signal: AbortSignal | undefined,
    work: (tx: LeaseTransaction) => Promise<T>): Promise<T> {
    const active = () => {
      if (signal?.aborted || Date.now() >= context.deadlineMs) throw new LeaseCancelled();
    };
    active();
    return db.transaction(async (tx) => {
      active();
      await tx.query(setContext, [context.actorId, context.organizationId, operation]);
      const result = await work({ query<Row>(...args: Parameters<Transaction["query"]>) {
        active();
        return tx.query<Row>(...args);
      } });
      active();
      return result;
    });
  }

  return {
    async execute(operation, rawInput, context) {
      const scope = Object.freeze({ ...context });
      const { organizationId: org, actorId, requestId, idempotencyKey } = scope;
      const refuse = (code: "denied" | "invalid" | "conflict" | "unavailable"): DataResult => ({ status: "refused", requestId, code });
      const ok = (data: unknown, revision: string, receipt?: string): DataResult =>
        ({ status: "ok", requestId, data, revision, ...(receipt ? { receipt } : {}) });
      if (!isOperation(operation) || !idempotencyKey) return refuse("invalid");
      const commandKey = idempotencyKey;
      const parsed = leaseOperations[operation].input.safeParse(rawInput);
      if (!parsed.success) return refuse("invalid");
      // A união inferida por safeParse conserva só os campos comuns do catálogo.
      const input = parsed.data as LeaseInput;
      const id = input.obligation;
      const args = JSON.stringify(input);
      const signal = options.signal?.(scope);
      const authorized = () => options.authorize(scope, operation, id) === true;

      async function replay(tx: LeaseTransaction) {
        const { rows: [row] } = await commandReceipt(tx, scope, commandKey, args);
        if (!row) return undefined;
        // O conflito também revela o recibo; sua autorização deve participar da entrega pelo IPC.
        if (options.authorize(scope, row.operation, row.obligation_id) !== true) return refuse("denied");
        if (row.operation !== operation || !row.same_arguments) return refuse("conflict");
        if (operation === "lease.acquire" || operation === "lease.renew") {
          const { rows: [proof] } = await tx.query<{ current: boolean }>(`SELECT EXISTS (
            SELECT FROM agrelli_persistence.work_leases WHERE ${validLease}) AS current`,
          [org, id, actorId, row.generation]);
          if (!proof?.current) return refuse("conflict");
        }
        return ok(row.result, row.generation, row.receipt_id);
      }

      async function record(tx: LeaseTransaction, data: unknown, revision: string) {
        const { rows: [row] } = await tx.query<{ receipt_id: string }>(`INSERT INTO agrelli_persistence.work_lease_receipts
          (organization_id, obligation_id, actor_id, command_key, operation, arguments, generation, result)
          VALUES ($1,$2,$3,$4,$5,$6::jsonb,$7::bigint,$8::jsonb) RETURNING receipt_id::text`,
        [org, id, actorId, commandKey, operation, args, revision, JSON.stringify(data)]);
        if (!row) throw new DataServiceError("unavailable");
        return ok(data, revision, row.receipt_id);
      }

      try {
        if (operation === "lease.reconcile") {
          function observed(effect: Effect) {
            return { kind: effect.state, generation: effect.generation, receiptId: effect.receipt_id,
              ...(effect.evidence_ref ? { evidenceRef: effect.evidence_ref } : {}) };
          }
          const first = await scoped(scope, operation, signal, async (tx) => {
            if (!authorized()) return { result: refuse("denied") };
            const prior = await replay(tx);
            if (prior) return { result: prior };
            const { rows: [effect] } = await readEffect(tx, org, id);
            if (!effect) return { result: refuse("conflict") };
            return effect.state === "pending" ? { effect } : { result: ok(observed(effect), effect.generation) };
          });
          if (first.result) return first.result;
          const effect = first.effect;
          if (!effect || effect.target.organizationId !== org || !authorized()) return refuse("denied");
          if (signal?.aborted || Date.now() >= scope.deadlineMs) return refuse("unavailable");
          // Releitura do provedor fora da transação. Este bind não recebe `execute`.
          const response = await options.reconcile(effect.target, { intentId: effect.intent_id, receiptId: effect.receipt_id });
          return await scoped(scope, operation, signal, async (tx) => {
            if (!authorized()) return refuse("denied");
            const prior = await replay(tx);
            if (prior) return prior;
            const { rows: [current] } = await readEffect(tx, org, id);
            if (!current || current.generation !== effect.generation || current.intent_id !== effect.intent_id ||
              current.receipt_id !== effect.receipt_id) return refuse("conflict");
            if (current.state !== "pending") return ok(observed(current), current.generation);
            const result = response.status === "ok" ? response.value : undefined;
            if (result?.status === "confirmed" && result.receiptId === effect.receipt_id) {
              current.state = "confirmed";
            } else if (result?.status === "not_performed" && reference.safeParse(result.evidenceRef).success) {
              current.state = "not_performed";
              current.evidence_ref = result.evidenceRef;
            } else {
              return ok(observed(current), current.generation);
            }
            const { affectedRows } = await tx.query(`UPDATE agrelli_persistence.work_effects SET state = $6, evidence_ref = $7
              WHERE organization_id = $1 AND obligation_id = $2 AND generation = $3::bigint AND intent_id = $4
                AND receipt_id = $5 AND state = 'pending' AND target = $8::jsonb`,
            [org, id, effect.generation, effect.intent_id, effect.receipt_id, current.state, current.evidence_ref,
              JSON.stringify(effect.target)]);
            if (affectedRows !== 1) throw new DataServiceError("unavailable");
            return record(tx, observed(current), current.generation);
          });
        }

        return await scoped(scope, operation, signal, async (tx) => {
          if (!authorized()) return refuse("denied");
          const prior = await replay(tx);
          if (prior) return prior;
          if (operation === "lease.enqueue") {
            const { rows: [existing] } = await tx.query<{ generation: string }>(`SELECT generation::text
              FROM agrelli_persistence.work_leases WHERE organization_id = $1 AND obligation_id = $2`, [org, id]);
            if (!existing) {
              const { affectedRows } = await tx.query(`INSERT INTO agrelli_persistence.work_leases
                (organization_id, obligation_id, message_id) SELECT $1, $2, msg_id
                FROM pgmq.send($3, jsonb_build_object('organization', $1::text, 'obligation', $2::text)) AS sent(msg_id)`,
              [org, id, queue]);
              if (affectedRows !== 1) throw new DataServiceError("unavailable");
            }
            return record(tx, { kind: "enqueued" }, existing?.generation ?? "0");
          }
          if (operation === "lease.acquire" && "durationMs" in input) {
            const { rows: [lease] } = await tx.query<Lease>(`WITH stamp AS MATERIALIZED (SELECT clock_timestamp() AS instant)
              UPDATE agrelli_persistence.work_leases SET generation = generation + 1, holder = $3,
                expires_at = stamp.instant + $4::integer * interval '1 millisecond' FROM stamp
              WHERE organization_id = $1 AND obligation_id = $2 AND closed_at IS NULL
                AND (expires_at IS NULL OR expires_at <= stamp.instant) RETURNING ${leaseResult}`,
            [org, id, actorId, input.durationMs]);
            if (!lease) return ok({ kind: "empty" }, "0");
            await setVisibility(tx, lease, org, id);
            return record(tx, { kind: "acquired", generation: lease.generation, expiresAt: lease.expires_at }, lease.generation);
          }
          if (!("generation" in input)) return refuse("invalid");
          const claim = [org, id, actorId, input.generation];
          if (operation === "lease.renew" && "durationMs" in input) {
            const { rows: [lease] } = await tx.query<Lease>(`UPDATE agrelli_persistence.work_leases
              SET expires_at = GREATEST(expires_at, clock_timestamp() + $5::integer * interval '1 millisecond')
              WHERE ${validLease} RETURNING ${leaseResult}`, [...claim, input.durationMs]);
            if (!lease) return refuse("conflict");
            await setVisibility(tx, lease, org, id);
            return record(tx, { kind: "renewed", generation: lease.generation, expiresAt: lease.expires_at }, lease.generation);
          }
          if (operation === "lease.complete") {
            const { rows: [lease] } = await tx.query<{ message_id: string }>(`UPDATE agrelli_persistence.work_leases
              SET holder = NULL, expires_at = NULL, closed_at = clock_timestamp() WHERE ${validLease}
                AND NOT EXISTS (SELECT FROM agrelli_persistence.work_effects
                  WHERE organization_id = $1 AND obligation_id = $2 AND state = 'pending') RETURNING message_id::text`, claim);
            if (!lease) return refuse("conflict");
            const { rows: [receipt] } = await tx.query<{ archived: boolean }>(`SELECT pgmq.archive($1,$2::bigint) AS archived
              WHERE EXISTS (SELECT FROM pgmq.q_agrelli_work WHERE msg_id = $2::bigint AND message =
                jsonb_build_object('organization', $3::text, 'obligation', $4::text))`, [queue, lease.message_id, org, id]);
            if (!receipt?.archived) throw new DataServiceError("unavailable");
            return record(tx, { kind: "completed" }, input.generation);
          }
          if (operation !== "lease.beginEffect" || !("intentId" in input)) return refuse("invalid");
          const target = options.effectTarget(scope, id);
          if (!target || target.organizationId !== org) return refuse("denied");
          const { connectionId, provider, providerVersion, accountId, resource, channel, direction, version } = target;
          const exactTarget: CapabilityTarget = { organizationId: org, connectionId, provider, providerVersion,
            accountId, resource, channel, direction, version };
          const { affectedRows } = await tx.query(`INSERT INTO agrelli_persistence.work_effects
            (organization_id, obligation_id, generation, target, intent_id, receipt_id)
            SELECT organization_id, obligation_id, generation, $5::jsonb, $6, $7
            FROM agrelli_persistence.work_leases WHERE ${validLease} ON CONFLICT DO NOTHING`,
          [...claim, JSON.stringify(exactTarget), input.intentId, input.receiptId]);
          if (affectedRows !== 1) return refuse("conflict");
          return record(tx, { kind: "pending", generation: input.generation, receiptId: input.receiptId }, input.generation);
        });
      } catch (error) {
        if (error instanceof LeaseCancelled) return refuse("unavailable");
        throw error;
      }
    },

    async lookupReceipt(key, context) {
      const scope = Object.freeze({ ...context });
      const { requestId } = scope;
      return scoped(scope, "lease.lookupReceipt", options.signal?.(scope), async (tx) => {
        const { rows: [row] } = await commandReceipt(tx, scope, key, null);
        if (!row || options.authorize(scope, row.operation, row.obligation_id) !== true) return { status: "pending", requestId };
        return { status: "ok", requestId, data: row.result, revision: row.generation, receipt: row.receipt_id };
      });
    },
  };
}
