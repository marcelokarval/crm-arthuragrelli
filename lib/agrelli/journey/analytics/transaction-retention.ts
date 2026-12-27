import { createHash } from "node:crypto";
import type { AnalyticsResult } from "./contract";
import type { JourneyCursorBinding } from "./cursor-store";
import type { AnalyticsFinalStatement } from "./transaction";

export interface JourneyTransactionRetention {
  retainRun(run: AnalyticsResult["run"]): void;
  retainFactSet(fact: { fact_set_id: string; digest: string }): void;
  retainCursor(handle: string, binding: JourneyCursorBinding): void;
}
/** Server-owned semantic leases, never arbitrary SQL supplied by an action/request. */
export function createJourneyTransactionRetention(organizationId: string) {
  const statements = new Map<string, AnalyticsFinalStatement>();
  let sealed = false;
  const add = (key: string, statement: AnalyticsFinalStatement) => {
    if (sealed) throw new Error("unavailable");
    statements.set(key, statement);
  };
  const registry: JourneyTransactionRetention = {
    retainFactSet: (fact) => {
      const f = structuredClone(fact);
      add(`0/${f.fact_set_id}`, {
        sql: "select agrelli_journey.read_retained_inputs_v1($1::uuid,$2::uuid,$3::text) is not null as valid",
        values: [organizationId, f.fact_set_id, f.digest],
        accept: (result) => result.rows.length === 1 && result.rows[0]?.valid === true,
      });
    },
    retainRun: (input) => {
      const run = structuredClone(input);
      if (run.organization_id !== organizationId) throw new Error("unavailable");
      add(`1/${run.inputs.fact_set_id}/${run.run_id}`, {
        sql: "select agrelli_journey.check_run_live_v1($1::uuid,$2::uuid,$3::uuid,$4::text,$5::text) valid",
        values: [
          organizationId,
          run.run_id,
          run.inputs.fact_set_id,
          run.inputs.digest,
          run.result_digest,
        ],
        accept: (result) => result.rows.length === 1 && result.rows[0]?.valid === true,
      });
    },
    retainCursor: (handle, input) => {
      const binding = structuredClone(input);
      const hash = createHash("sha256").update(handle).digest("hex");
      add(`2/${binding.fact_set_id}/${binding.run_id}/${hash}`, {
        sql: "select agrelli_journey.check_cursor_live_v1($1::uuid,$2::text,$3::jsonb) valid",
        values: [organizationId, hash, JSON.stringify(binding)],
        accept: (result) => result.rows.length === 1 && result.rows[0]?.valid === true,
      });
    },
  };
  return {
    registry,
    seal: () => {
      sealed = true;
      return [...statements.entries()]
        .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
        .map(([, value]) => value);
    },
  };
}
