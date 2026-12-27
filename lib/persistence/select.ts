import { z } from "zod";
import type { DatabaseIdentity, DatabaseSession, DataPort } from "./contracts/database";
import { DataServiceError } from "./contracts/errors";
import { identitySchema, parseDataConfig } from "./config";

type Factories = {
  pglite: (dataDir: string) => Promise<DatabaseSession>;
};

// O schema estrito declara as chaves da raiz. Mapas e objetos internos
// precisam nomear cada campo permitido; true designa uma folha escalar.
type Fields = { readonly [key: string]: true | Fields };
type Operation = {
  readonly kind: "read" | "mutation";
  readonly input: z.ZodObject;
  readonly nestedFields?: Fields;
};
type Catalog = Readonly<Record<string, Operation>>;

const identifier = z.string().min(1).refine((v) => v.trim() === v);
const contextSchema = z.strictObject({
  version: z.literal(1),
  requestId: identifier,
  actorId: identifier,
  organizationId: identifier,
  purpose: identifier,
  deadlineMs: z.number().int().refine((value) => value > Date.now()),
  idempotencyKey: identifier.optional(),
  expectedRevision: identifier.optional(),
});

// Os esquemas de domínio são definidos pelo serviço, nunca pelo envelope.
// Também excluir parâmetros de infraestrutura em mapas dinâmicos aninhados.
const reserved = new Set([
  "engine", "databaseengine", "databaseurl", "databasedatadir", "databaseid", "datadir",
  "connectionref", "connectionstring", "dsn", "credentials", "credential", "password",
  "secret", "token", "sql", "rawsql", "role", "tenant", "tenantid", "organizationid", "actorid",
  "proto", "constructor", "prototype", "pghost", "pgport", "pgdatabase", "pguser",
  "pgpassword", "pgservice", "pgpassfile", "pgoptions", "pgsslkey", "pgsslcert",
]);

function checkInput(value: unknown, fields: true | Fields, depth = 0): void {
  if (depth > 32) throw new DataServiceError("invalid_request");
  if (value === null || typeof value !== "object") return;
  if (Array.isArray(value)) {
    for (const item of value) checkInput(item, fields, depth + 1);
    return;
  }
  if (fields === true) throw new DataServiceError("invalid_request");
  for (const [name, child] of Object.entries(value)) {
    const allowed = Object.hasOwn(fields, name) && fields[name];
    if (!allowed || reserved.has(name.replace(/[_-]/g, "").toLowerCase())) {
      throw new DataServiceError("invalid_request");
    }
    checkInput(child, allowed, depth + 1);
  }
}

// O chamador autenticado fornece o contexto fora do corpo. Validação estrutural
// não concede acesso: cada operação ainda exige autorização no serviço de dados.
function expose(session: DatabaseSession, catalog: Catalog): DataPort {
  const operations = new Map(Object.entries(catalog).map(([name, rule]) => {
    const fields: Fields = Object.fromEntries(Object.keys(rule.input.shape).map((key) =>
      [key, rule.nestedFields?.[key] ?? true] as const));
    return [name, { kind: rule.kind, input: rule.input.strict(), fields }] as const;
  }));
  let closing: Promise<void> | undefined;
  return {
    async execute(operation, input, context) {
      if (closing) throw new DataServiceError("unavailable");
      const rule = operations.get(operation);
      const ctx = contextSchema.safeParse(context);
      if (!rule || !ctx.success || (rule.kind === "mutation" && !ctx.data.idempotencyKey)) {
        throw new DataServiceError("invalid_request");
      }
      checkInput(input, rule.fields);
      const parsed = rule.input.safeParse(input);
      if (!parsed.success) throw new DataServiceError("invalid_request");
      // Um transform do schema pode introduzir chaves que não existiam no JSON.
      checkInput(parsed.data, rule.fields);
      try {
        return await session.execute(operation, parsed.data, ctx.data);
      } catch {
        // O erro de transporte não diz se uma mutação foi confirmada.
        const { requestId } = ctx.data;
        return rule.kind === "mutation"
          ? { status: "uncertain", requestId }
          : { status: "refused", code: "unavailable", requestId };
      }
    },
    async lookupReceipt(key, context) {
      if (closing) throw new DataServiceError("unavailable");
      const ctx = contextSchema.safeParse(context);
      if (!ctx.success || !identifier.safeParse(key).success ||
          (ctx.data.idempotencyKey !== undefined && ctx.data.idempotencyKey !== key)) {
        throw new DataServiceError("invalid_request");
      }
      try {
        return await session.lookupReceipt(key, ctx.data);
      } catch {
        // A conciliação continua pendente. Nunca admitir reenvio por falta de leitura.
        return { status: "pending", requestId: ctx.data.requestId };
      }
    },
    close() {
      closing ??= Promise.resolve().then(() => session.close()).catch(() => {
        throw new DataServiceError("unavailable");
      });
      return closing;
    },
  };
}

export async function selectDataPort(
  rawConfig: unknown,
  expected: DatabaseIdentity,
  factories: Factories,
  operations: Catalog,
): Promise<DataPort> {
  const config = parseDataConfig(rawConfig);
  const required = identitySchema.safeParse(expected);
  if (!required.success) throw new DataServiceError("invalid_config");

  let session: DatabaseSession | undefined;
  try {
    session = await factories.pglite(config.dataDir);
    const actual = identitySchema.parse(session.identity);
    if (actual.databaseId !== required.data.databaseId ||
        actual.schemaVersion !== required.data.schemaVersion ||
        !required.data.capabilities.every((cap) => actual.capabilities.includes(cap))) {
      throw new DataServiceError("unavailable");
    }
    return expose(session, operations);
  } catch {
    try { await session?.close(); } catch { /* A falha de abertura continua impeditiva. */ }
    throw new DataServiceError("unavailable");
  }
}
