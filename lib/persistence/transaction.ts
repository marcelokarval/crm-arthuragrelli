import type { PGliteInterface } from "@electric-sql/pglite";
import type { DataResult, RequestContext } from "./contracts/database";
import { DataServiceError } from "./contracts/errors";

type Statement<Arguments> = Readonly<{
  sql: string;
  parameters: (args: Arguments, scope: RequestContext) => unknown[];
}>;

type WrittenFact<Input, Fact> = Readonly<{ input: Input; fact: Fact }>;

// Descritores privados do serviço. O chamador da DataPort não fornece SQL,
// callbacks nem escopo autenticado no payload da operação.
export type Mutation<Input, Fact> = Readonly<{
  name: string;
  authorize: Statement<Input>;
  fact: Statement<Input>;
  event: Statement<WrittenFact<Input, Fact>>;
  receipt: Statement<WrittenFact<Input, Fact> & { readonly position: string }>;
}>;

const setContext = `SELECT
  pg_catalog.set_config('agrelli.actor_id', $1, true),
  pg_catalog.set_config('agrelli.organization_id', $2, true),
  pg_catalog.set_config('agrelli.operation', $3, true)`;

class MutationCancelled extends Error {}

export async function runMutation<Input, Fact>(db: Pick<PGliteInterface, "transaction">,
  operation: Mutation<Input, Fact>, input: Input, context: RequestContext, signal?: AbortSignal): Promise<DataResult> {
  const scope = Object.freeze({ ...context });
  const { requestId, actorId, organizationId, deadlineMs } = scope;

  function requireTime() {
    if (signal?.aborted || Date.now() >= deadlineMs) throw new MutationCancelled();
  }

  try {
    requireTime();
    const written = await db.transaction(async (tx) => {
      requireTime();
      await tx.query(setContext, [actorId, organizationId, operation.name]);

      async function readOne<Row extends object, Args>(statement: Statement<Args>, args: Args): Promise<Row> {
        requireTime();
        const parameters = statement.parameters(args, scope);
        requireTime();
        const { rows } = await tx.query<Row>(statement.sql, parameters);
        const [row] = rows;
        if (rows.length !== 1 || !row) throw new DataServiceError("unavailable");
        return row;
      }

      const { allowed } = await readOne<{ allowed: boolean }, Input>(operation.authorize, input);
      if (allowed !== true) return null;

      const fact = await readOne<{ data: Fact }, Input>(operation.fact, input);
      if (!Object.hasOwn(fact, "data")) throw new DataServiceError("unavailable");
      const { data } = fact;

      const args = { input, fact: data };
      const { position } = await readOne<{ position: string }, typeof args>(operation.event, args);
      if (typeof position !== "string" || !position.trim()) throw new DataServiceError("unavailable");

      const receiptArgs = { ...args, position };
      const { receipt } = await readOne<{ receipt: string }, typeof receiptArgs>(operation.receipt, receiptArgs);
      if (typeof receipt !== "string" || !receipt.trim()) throw new DataServiceError("unavailable");
      requireTime();
      return { data, position, receipt };
    });

    // A posição do evento só confirma algo depois que o driver resolve COMMIT.
    return written
      ? { status: "ok", requestId, data: written.data, revision: written.position, receipt: written.receipt }
      : { status: "refused", requestId, code: "denied" };
  } catch (error) {
    // Se o rollback também falhar, o driver propaga essa falha no lugar do
    // cancelamento. A DataPort a trata como incerta, sem promover um recibo.
    if (error instanceof MutationCancelled) return { status: "refused", requestId, code: "unavailable" };
    throw error;
  }
}
