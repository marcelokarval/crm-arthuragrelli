/** Bootstrap privado T13. Nenhum IO no import; o root injeta a autoridade humana real.
 * Não oferece grant por argv/JSON, endpoint, DDL, seed automático ou fallback owner/runtime.
 */
import { createHash } from "node:crypto";
import { z } from "zod";
import type { SupabaseClient } from "@supabase/supabase-js";
import {
  JourneyFixtureFailure,
  journeyFixtureEnvironmentSchema,
  journeyFixtureSavedViewLimitsSchema,
  journeyFixtureTargetKindSchema,
  journeyFixtureTargetMatches,
  type JourneyFixtureReceipt,
} from "./agrelli-journey-browser-fixture";
import { runAuthorizedJourneyFixture } from "./agrelli-journey-operational-adapter";

export const JOURNEY_PACKET_PATH = "docs/agrelli/jornada-aquisicao/T12-T13-PROVA.md";
/** Freeze deste candidato, não promessa de que 0254 seja a última migration futura.
 * 0245 é pré-requisito; 0246+ são delta sujeito à aprovação humana separada. */
export const JOURNEY_BOOTSTRAP_SOURCES = Object.freeze([
  "supabase/migrations/20261002120000_0245_agrelli_fingerprint_360.sql",
  "supabase/migrations/20261002200000_0246_agrelli_journey_source_facts.sql",
  "supabase/migrations/20261002210000_0247_agrelli_journey_retained_runs.sql",
  "supabase/migrations/20261002220000_0248_agrelli_journey_configuration_catalog.sql",
  "supabase/migrations/20261002230000_0249_agrelli_analytics_conversations.sql",
  "supabase/migrations/20261003000000_0250_agrelli_saved_views.sql",
  "supabase/migrations/20261003010000_0251_agrelli_journey_capture_observations.sql",
  "supabase/migrations/20261003020000_0252_agrelli_journey_validation_gates.sql",
  "supabase/migrations/20261003030000_0253_agrelli_saved_view_call_history.sql",
  "supabase/migrations/20261003040000_0254_agrelli_saved_view_changes.sql",
  "scripts/agrelli-journey-browser-fixture.ts",
  "scripts/agrelli-journey-operational-adapter.ts",
  "scripts/agrelli-journey-operational-bootstrap.ts",
  "scripts/agrelli-journey-operational.ts",
  "lib/supabase/admin-client.ts",
  "lib/supabase/admin.ts",
] as const);
const optionsSchema = z.strictObject({
  fixtureId: z.uuid().toLowerCase(),
  requested_target_kind: journeyFixtureTargetKindSchema,
  parameters: z.strictObject({
    window_ms: z.literal(60000),
    run_ttl_ms: z.literal(3600000),
    cursor_ttl_ms: z.literal(60000),
  }),
  saved_view_limits: journeyFixtureSavedViewLimitsSchema,
});
export type JourneyBootstrapOptions = z.infer<typeof optionsSchema>;
export interface JourneyApprovalRequest {
  readonly options: JourneyBootstrapOptions;
  readonly packet_path: typeof JOURNEY_PACKET_PATH;
  readonly source_paths: readonly string[];
  readonly retention: "complete_and_partial_fixture_state";
}
const sha256 = z.string().regex(/^[a-f0-9]{64}$/);
const approvalSchema = z.strictObject({
  environment: journeyFixtureEnvironmentSchema,
  packet_sha256: sha256,
  source_sha256: z.record(z.string(), sha256),
  /** Gerada/guardada pelo contexto privado. Nunca vem do CLI nem sai no recibo. */
  fixture_password: z.string().min(12),
  runtime_login: z.string().min(1),
  owner_login: z.string().min(1),
  schema_readback: z
    .strictObject({
      evidence_id: z.string().trim().min(1),
      environment_id: z.string().trim().min(1),
      migration_sha256: z.record(z.string(), sha256),
      expected_definitions_verified: z.literal(true),
    })
    .optional(),
});
export type JourneyTrustedApproval = z.infer<typeof approvalSchema>;
export interface TrustedJourneyApprovalSource {
  /** Capability de código confiável, não desserializável. Root verifica aprovação humana,
   * vínculo app/Auth/PG, delta aceito, capacidade 8/8/4 e retenção antes de devolver.
   * Referências/hashes são metadados de escopo; não autenticam a aprovação. */
  authorize(request: JourneyApprovalRequest): Promise<JourneyTrustedApproval | null>;
}
export interface JourneyBootstrapConnection {
  readonly connectionParameters: { host: string; port: number; database: string };
  query(sql: string, parameters?: unknown[]): Promise<{ rows: Record<string, unknown>[] }>;
  close(): Promise<void>;
}
export interface JourneyBootstrapEnvironment {
  NEXT_PUBLIC_SUPABASE_URL?: string;
  SUPABASE_SERVICE_ROLE_KEY?: string;
  SUPABASE_DB_URL?: string;
  SUPABASE_DB_ADMIN_URL?: string;
}
/** Seams privados de teste/harness. Nunca recebidos de browser, JSON ou CLI. */
export interface JourneyBootstrapIO {
  readSource(path: string): Promise<string>;
  readEnvironment(): JourneyBootstrapEnvironment;
  connect(url: string): Promise<JourneyBootstrapConnection>;
  createAdmin(url: string, key: string): Promise<SupabaseClient>;
  createHarnessAdmin?: () => Promise<SupabaseClient>;
  runner: typeof runAuthorizedJourneyFixture;
}
function freeze<T>(value: T): T {
  if (value && typeof value === "object") {
    for (const child of Object.values(value)) freeze(child);
    Object.freeze(value);
  }
  return value;
}
export class JourneyBootstrapFailure extends Error {
  constructor(
    readonly code: string,
    readonly receipt?: JourneyFixtureReceipt,
    readonly cleanup_failed = false,
  ) {
    super(code);
  }
}
const fail = (code: string): never => {
  throw new JourneyBootstrapFailure(code);
};
const digest = (text: string) => createHash("sha256").update(text).digest("hex");
const defaults: JourneyBootstrapIO = {
  readSource: async (path) => {
    // Somente paths fixos do manifesto; não há path controlável por aprovação/argv.
    if (
      path !== JOURNEY_PACKET_PATH &&
      !(JOURNEY_BOOTSTRAP_SOURCES as readonly string[]).includes(path)
    )
      return fail("source_forbidden");
    const { readFile } = await import("node:fs/promises");
    const { resolve } = await import("node:path");
    return readFile(
      typeof __dirname === "string"
        ? resolve(__dirname, "..", path)
        : new URL(`../${path}`, import.meta.url),
      "utf8",
    );
  },
  readEnvironment: () => ({
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY,
    SUPABASE_DB_URL: process.env.SUPABASE_DB_URL,
    SUPABASE_DB_ADMIN_URL: process.env.SUPABASE_DB_ADMIN_URL,
  }),
  connect: async (url) => {
    const { default: pg } = await import("pg");
    const client = new pg.Client({
      connectionString: url,
      connectionTimeoutMillis: 5000,
      query_timeout: 10000,
    });
    let broken = false;
    // Não usar pool/logger do app: erros pg podem conter credenciais/conexão.
    client.on("error", () => {
      broken = true;
    });
    try {
      await client.connect();
    } catch {
      try {
        await client.end();
      } catch {
        return fail("connection_cleanup_failed");
      }
      return fail("connection_unavailable");
    }
    const actual = (
      client as unknown as {
        connectionParameters: JourneyBootstrapConnection["connectionParameters"];
      }
    ).connectionParameters;
    return {
      // Nunca exportar os demais campos internos de pg (password/connectionString).
      connectionParameters: { host: actual.host, port: actual.port, database: actual.database },
      query: async (sql, values) => {
        if (broken) return fail("connection_unavailable");
        try {
          return { rows: (await client.query(sql, values)).rows };
        } catch {
          return fail("query_unavailable");
        }
      },
      close: async () => {
        try {
          await client.end();
        } catch {
          return fail("connection_cleanup_failed");
        }
      },
    };
  },
  createAdmin: async (url, key) => {
    const { createAdminClientWithCredentials } = await import("../lib/supabase/admin-client");
    return createAdminClientWithCredentials(url, key);
  },
  runner: runAuthorizedJourneyFixture,
};
async function verifySources(
  io: JourneyBootstrapIO,
  approval: JourneyTrustedApproval,
): Promise<void> {
  const keys = Object.keys(approval.source_sha256);
  if (
    keys.length !== JOURNEY_BOOTSTRAP_SOURCES.length ||
    JOURNEY_BOOTSTRAP_SOURCES.some((p) => !keys.includes(p))
  )
    fail("source_manifest_mismatch");
  // Confere packet e TODAS as fontes antes de ler ambiente ou construir clientes.
  const paths = [JOURNEY_PACKET_PATH, ...JOURNEY_BOOTSTRAP_SOURCES];
  const contents = await Promise.all(paths.map((p) => io.readSource(p)));
  if (
    digest(contents[0]!) !== approval.packet_sha256 ||
    JOURNEY_BOOTSTRAP_SOURCES.some((p, i) => digest(contents[i + 1]!) !== approval.source_sha256[p])
  )
    fail("source_hash_mismatch");
}
function connectionUrl(value: string | undefined, approval: JourneyTrustedApproval): string {
  if (!value) return fail("configuration_unavailable");
  try {
    const url = new URL(value);
    const db = approval.environment.database;
    // Queries de libpq podem alterar host/usuário/SSL e invalidar o alvo conferido.
    if (
      !["postgres:", "postgresql:"].includes(url.protocol) ||
      url.search ||
      url.hash ||
      url.hostname.replace(/^\[|\]$/g, "") !== db.host ||
      Number(url.port || 5432) !== db.port ||
      decodeURIComponent(url.pathname.slice(1)) !== db.name ||
      !url.username ||
      !url.password
    )
      return fail("environment_forbidden");
    return value;
  } catch {
    return fail("environment_forbidden");
  }
}
const tables = [
  "public.organizations",
  "public.user_organizations",
  "auth.users",
  "integration.provider_connections",
  "agrelli_journey.sites",
  "agrelli_journey.site_connection_bindings",
  "agrelli_journey.page_definitions",
  "agrelli_journey.page_versions",
  "agrelli_journey.analytics_configurations",
  "agrelli_journey.saved_view_limits",
  "agrelli_journey.analytics_runs",
  "agrelli_journey.analytics_conversations",
  "agrelli_journey.saved_views",
  "agrelli_journey.analytics_turn_attempts",
  "agrelli_journey.analytics_tool_calls",
  "agrelli_journey.saved_view_ai_operations",
];
const ownerInsertTables = [
  "public.organizations",
  "public.user_organizations",
  "agrelli_journey.sites",
  "agrelli_journey.site_connection_bindings",
  "agrelli_journey.page_definitions",
  "agrelli_journey.page_versions",
  "agrelli_journey.analytics_configurations",
  "agrelli_journey.saved_view_limits",
];
const ownerSelectTables = [...ownerInsertTables, "auth.users", "integration.provider_connections"];
const functions = [
  "public.agrelli_provider_connection_360_v1(uuid,text,text,text,text)",
  "public.agrelli_fingerprint_capture_360_v1(uuid,uuid,jsonb)",
  "public.agrelli_fingerprint_ingest_360_v1(uuid,uuid,jsonb)",
  "agrelli_journey.list_configurations_v1(uuid,integer,uuid)",
  "agrelli_journey.publish_source_v1(uuid,uuid,jsonb,jsonb)",
  "agrelli_journey.capture_inputs_v1(uuid,uuid,jsonb)",
  "agrelli_journey.validate_run_record_v1(uuid,uuid,uuid,text,jsonb)",
  "agrelli_journey.read_run_v1(uuid,uuid)",
];
// validate_run_record é helper privado owner-only (0252); presença não implica grant worker.
const workerFunctions = functions.filter(
  (f) => !f.startsWith("agrelli_journey.validate_run_record_v1("),
);
async function preflight(
  client: JourneyBootstrapConnection,
  approval: JourneyTrustedApproval,
  kind: "runtime" | "owner",
) {
  const db = approval.environment.database;
  const actual = client.connectionParameters;
  if (actual.host !== db.host || actual.port !== db.port || actual.database !== db.name)
    fail("environment_forbidden");
  const identity = await client.query(
    "select session_user::text as login, current_user::text as current_role, current_database() as database, current_setting('server_version_num')::integer as version",
  );
  const row = identity.rows[0];
  const expected = kind === "runtime" ? approval.runtime_login : approval.owner_login;
  if (
    !row ||
    identity.rows.length !== 1 ||
    row.login !== expected ||
    row.current_role !== expected ||
    row.database !== db.name ||
    !Number.isInteger(row.version) ||
    Number(row.version) < 150000
  )
    fail(`${kind}_identity_forbidden`);
  let opened = false;
  try {
    await client.query("begin read only");
    opened = true;
    await client.query("set local role agrelli_worker");
    const role = await client.query("select current_user::text as current_role");
    if (role.rows.length !== 1 || role.rows[0]?.current_role !== "agrelli_worker")
      fail(`${kind}_role_required`);
    const schema = await client.query(
      "select not exists (select 1 from unnest($1::text[]) t(name) where not exists (select 1 from pg_catalog.pg_class c join pg_catalog.pg_namespace n on n.oid=c.relnamespace where n.nspname || '.' || c.relname = t.name)) and not exists (select 1 from unnest($2::text[]) f(name) where to_regprocedure(name) is null) as present",
      [tables, functions],
    );
    if (schema.rows.length !== 1 || schema.rows[0]?.present !== true) fail("schema_delta_required");
    const execute = await client.query(
      "select not exists (select 1 from unnest($1::text[]) f(name) where not has_function_privilege(current_user, name, 'EXECUTE')) as allowed",
      [workerFunctions],
    );
    if (execute.rows.length !== 1 || execute.rows[0]?.allowed !== true)
      fail(`${kind}_role_required`);
  } catch (error) {
    if (error instanceof JourneyBootstrapFailure && error.code === "schema_delta_required")
      throw error;
    fail(`${kind}_role_required`);
  } finally {
    if (opened) await client.query("rollback");
  }
  if (kind === "owner") {
    const privileges = await client.query(
      "select not exists (select 1 from unnest($1::text[]) t(name) where not has_table_privilege(current_user, name, 'INSERT')) and not exists (select 1 from unnest($2::text[]) t(name) where not has_table_privilege(current_user, name, 'SELECT')) as allowed",
      [ownerInsertTables, ownerSelectTables],
    );
    if (privileges.rows.length !== 1 || privileges.rows[0]?.allowed !== true)
      fail("owner_privilege_required");
  }
}
/** Chamar somente de contexto privado autorizado. Sem source real, zero IO. */
export async function bootstrapAuthorizedJourneyFixture(
  options: JourneyBootstrapOptions,
  source?: TrustedJourneyApprovalSource,
  overrides: Partial<JourneyBootstrapIO> = {},
): Promise<JourneyFixtureReceipt> {
  const parsed = optionsSchema.safeParse(options);
  if (!parsed.success) return fail("invalid_options");
  if (typeof source?.authorize !== "function") return fail("approval_unavailable");
  const authorize = source.authorize.bind(source);
  // Captura seams antes do primeiro await; o callback não pode substituí-los durante aprovação.
  const io = Object.freeze({ ...defaults, ...overrides });
  const request: JourneyApprovalRequest = freeze({
    options: parsed.data,
    packet_path: JOURNEY_PACKET_PATH,
    source_paths: [...JOURNEY_BOOTSTRAP_SOURCES],
    retention: "complete_and_partial_fixture_state" as const,
  });
  let approval: JourneyTrustedApproval;
  try {
    const result = approvalSchema.safeParse(await authorize(request));
    if (!result.success) return fail("approval_unavailable");
    approval = freeze(result.data);
  } catch {
    return fail("approval_unavailable");
  }
  const environment = approval.environment;
  if (
    !journeyFixtureTargetMatches(
      environment,
      request.options.requested_target_kind,
      request.options.fixtureId,
    )
  )
    return fail("environment_forbidden");
  if (
    environment.approved_target.kind === "shared_local_fixture_tenant" &&
    environment.approved_target.approved_packet_sha256 !== approval.packet_sha256
  )
    return fail("packet_scope_mismatch");
  if (environment.approved_target.kind === "exclusive_pg_harness" && !io.createHarnessAdmin)
    return fail("harness_adapter_required");
  const schemaReadback = approval.schema_readback;
  const migrations = JOURNEY_BOOTSTRAP_SOURCES.filter((p) => p.startsWith("supabase/migrations/"));
  if (
    !schemaReadback ||
    schemaReadback.environment_id !== environment.environment_id ||
    Object.keys(schemaReadback.migration_sha256).length !== migrations.length ||
    migrations.some((p) => schemaReadback.migration_sha256[p] !== approval.source_sha256[p])
  )
    return fail("schema_delta_required");
  let runtime: JourneyBootstrapConnection | undefined;
  let owner: JourneyBootstrapConnection | undefined;
  let receipt: JourneyFixtureReceipt | undefined;
  let failure: JourneyBootstrapFailure | undefined;
  let cleanupFailed = false;
  try {
    await verifySources(io, approval);
    const env = { ...io.readEnvironment() };
    const runtimeUrl = connectionUrl(env.SUPABASE_DB_URL, approval);
    const ownerUrl = connectionUrl(env.SUPABASE_DB_ADMIN_URL, approval);
    if (
      environment.approved_target.kind === "shared_local_fixture_tenant" &&
      (env.NEXT_PUBLIC_SUPABASE_URL !== environment.auth_origin || !env.SUPABASE_SERVICE_ROLE_KEY)
    )
      fail("configuration_unavailable");
    runtime = await io.connect(runtimeUrl);
    await preflight(runtime, approval, "runtime");
    owner = await io.connect(ownerUrl);
    if (owner === runtime) fail("independent_connections_required");
    await preflight(owner, approval, "owner");
    await verifySources(io, approval);
    const admin =
      environment.approved_target.kind === "exclusive_pg_harness"
        ? await io.createHarnessAdmin!()
        : await io.createAdmin(env.NEXT_PUBLIC_SUPABASE_URL!, env.SUPABASE_SERVICE_ROLE_KEY!);
    let released = false;
    const owned = owner;
    receipt = await io.runner(
      { ...request.options, argv: ["--apply"], password: approval.fixture_password },
      {
        admin,
        authorizeApply: async () => environment,
        connectOwner: async () => ({
          connectionParameters: { ...owned.connectionParameters },
          query: async (sql, values) => {
            if (released) return fail("connection_released");
            return owned.query(sql, values);
          },
          release: () => {
            released = true;
          },
        }),
      },
    );
  } catch (error) {
    if (error instanceof JourneyFixtureFailure)
      failure = new JourneyBootstrapFailure("fixture_partial", error.receipt);
    else
      failure =
        error instanceof JourneyBootstrapFailure
          ? error
          : new JourneyBootstrapFailure("bootstrap_unavailable");
    if (failure.code === "connection_cleanup_failed") cleanupFailed = true;
  } finally {
    // Cada conexão adquirida é fechada mesmo se a outra falhar. Nunca apaga estado sintético.
    for (const client of new Set([owner, runtime]))
      if (client) {
        try {
          await client.close();
        } catch {
          cleanupFailed = true;
        }
      }
  }
  if (cleanupFailed)
    throw new JourneyBootstrapFailure(
      failure?.code ?? "cleanup_failed",
      failure?.receipt ?? (receipt ? { ...receipt, mode: "partial" } : undefined),
      true,
    );
  if (failure) throw failure;
  return receipt!;
}
