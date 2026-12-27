import { membershipSql, MEMBERSHIP_SOURCE_PATH, membershipPerformanceMode } from "../fixtures/agrelli-journey-membership-experiment";
import { ARRAY_WALK_FUNCTION, ARRAY_WALK_FUNCTION_SHA256, WALK_ORIGINAL, WALK_SOURCE_PATH, arrayWalkSql } from "../fixtures/agrelli-journey-array-walk-experiment";
import { CAPTURE_MIGRATION, capturePlanCorrelation, captureExperimentBindings, captureExperimentSql } from "../fixtures/agrelli-journey-capture-experiment";
import { createHash, randomUUID } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { cpus, loadavg, freemem, totalmem, release, platform } from "node:os";
import path from "node:path";
import { performance } from "node:perf_hooks";
import pg from "pg";
import { afterAll, expect, it } from "vitest";
import { ingestFingerprint360, fingerprint360Reference } from "../../lib/agrelli/fingerprint/360/ingest";
import { PostgresFingerprint360Repository } from "../../lib/agrelli/fingerprint/360/postgres";
import { analyticsPageKey, analyticsResultSchema, analyticsEvidencePageSchema, type AnalyticsQuery } from "../../lib/agrelli/journey/analytics/contract";
import { ANALYTICS_INVESTIGATOR_CATALOG, analyticsEpisodeFactsResponseSchema } from "../../lib/agrelli/journey/analytics/investigator-contract";
import { JOURNEY_RETAINED_VERSIONS, type JourneyConfiguration } from "../../lib/agrelli/journey/analytics/configuration";
import { dispatchAnalytics } from "../../lib/agrelli/journey/analytics/transport";
import { replayJourneyRun, type JourneyStorageDependencies } from "../../lib/agrelli/journey/analytics/run-store";
import { performanceCohort, performanceDeliveries, performanceIngressInput, performanceManifest, referencePerformanceEpisodes, PERFORMANCE_PAGES, type PerformanceOptions, type PerformanceSample } from "../fixtures/agrelli-journey-performance";

if (!process.env.TEST_DB_CONTAINER || !process.env.TEST_DB_PORT) throw new Error("use pnpm test:db");
// Opt-in keeps a diagnostic pilot out of the ordinary invariant suite.
const enabled = process.env.T07_PERFORMANCE_PILOT === "1";
const progressiveStages = process.env.T07_PROGRESSIVE_STAGES;
if (progressiveStages !== undefined && (!enabled || !["500", "1000", "500,1000"].includes(progressiveStages))) throw new Error("progressive stages require pilot and exactly 500, 1000 or 500,1000");
const d6 = process.env.T07_POST0252_DIAGNOSTIC === "1";
const d8Performance = process.env.T07_ARRAY_WALK_PERFORMANCE === "1";
const d9Performance = membershipPerformanceMode(process.env.T07_MEMBERSHIP_PERFORMANCE, enabled, progressiveStages, d6, d8Performance);
const walkPerformance = d8Performance || d9Performance;
if (d8Performance && (!enabled || progressiveStages !== "1000" || d6)) throw new Error("D8 performance requires pilot, exclusive1000 and no D6 instrumentation");
if (d6 && (!enabled || progressiveStages !== "1000")) throw new Error("D6 requires pilot and exclusive stage1000");
const progressive = progressiveStages !== undefined;
const stages = progressive ? progressiveStages!.split(",").map(Number) : [100,500,1000];
const diagnosticEnabled = process.env.T07_CAPTURE_DIAGNOSTIC === "1";
const estimatedOnly = process.env.T07_ESTIMATED_ONLY === "1";
const lateralEnabled = process.env.T07_LATERAL_EXPERIMENT === "1";
const experimentEnabled = process.env.T07_CAPTURE_EXPERIMENT === "1";
const statisticsEnabled = process.env.T07_STATISTICS_DIAGNOSTIC === "1";
const sequenceEnabled = process.env.T07_SEQUENCE_DIAGNOSTIC === "1";
if (estimatedOnly && !lateralEnabled) throw new Error("estimated-only requires lateral experiment");
if ([enabled, diagnosticEnabled, sequenceEnabled, statisticsEnabled, experimentEnabled, lateralEnabled].filter(Boolean).length > 1) throw new Error("choose one T07 experiment");
const databaseConnection = {
  host: "127.0.0.1", port: Number(process.env.TEST_DB_PORT), user: "postgres", password: "postgres", database: "postgres",
  statement_timeout: 30_000, connectionTimeoutMillis: 5_000,
  options: "-c lock_timeout=5000 -c idle_in_transaction_session_timeout=45000",
};
const pool = new pg.Pool({ ...databaseConnection, max: 2 });
afterAll(async () => { await pool.end(); });
const root = process.cwd();
const output = path.join(root, "docs/agrelli/jornada-aquisicao/artifacts/t07");
const stamp = `${new Date().toISOString().replace(/[:.]/g, "-")}-${process.pid}`;
const measuredFiles = [
  "supabase/migrations/20261002210000_0247_agrelli_journey_retained_runs.sql",
  "supabase/migrations/20261003010000_0251_agrelli_journey_capture_observations.sql",
  "supabase/migrations/20261003020000_0252_agrelli_journey_validation_gates.sql",
  "lib/agrelli/journey/analytics/transaction.ts", "lib/agrelli/journey/analytics/transaction-retention.ts",
  "tests/fixtures/agrelli-journey-capture-experiment.ts",
  ...(d9Performance ? ["tests/fixtures/agrelli-journey-membership-experiment.ts",MEMBERSHIP_SOURCE_PATH] : []),
  ...(walkPerformance ? ["tests/fixtures/agrelli-journey-array-walk-experiment.ts", "tests/fixtures/agrelli-journey-walk-experiment.ts"] : []),
  "supabase/baseline.sql", "scripts/test-db.sh", "vitest.db.config.ts", "tests/db/banco-limpo-por-arquivo.ts",
  "tests/invariants/agrelli-journey-performance.test.ts", "tests/fixtures/agrelli-journey-performance.ts",
  "supabase/migrations/20261002230000_0249_agrelli_analytics_conversations.sql",
  ...["contract", "time", "policy", "source", "episodes", "episodes-query", "outcomes", "outcomes-query", "filters", "aggregation-query", "configuration", "configuration-contract", "fact-set-store", "run-store", "storage-query", "evidence-query", "evidence-store", "cursor-store", "investigator-contract", "transport"].map(n => `lib/agrelli/journey/analytics/${n}.ts`),
  ...["ingest", "postgres", "extract", "catalog", "artifact"].map(n => `lib/agrelli/fingerprint/360/${n}.ts`),
];
const hashes = () => Object.fromEntries(measuredFiles.map(file => [file, createHash("sha256").update(readFileSync(path.join(root, file))).digest("hex")]));
type Measurement = PerformanceSample & { stage: string; scenario: string; arrivals: number; sqlstate?: string; serialized_bytes?: number; artifact_flush_ms_inside?: number; notice_processing_ms_inside?: number; instrumentation?: string };
type Statement = { stage: string; sql: string; values: unknown[] };
const measurements: Measurement[] = [];
const cases: Record<string, unknown>[] = [];
const plans: Record<string, unknown>[] = [];
let current = { scenario: "setup", arrivals: 0 };
let activeStage = "setup";
let sqlTimeoutObserved = false;
let lastStatements: Statement[] = [];
let report: Record<string, unknown> = {};
let flushTotalMs = 0;
let noticeProcessingMs = 0;
let sequenceObserver: pg.Client | null = null;
const operationTrace: Record<string, unknown>[] = [];
const internalPlans: Record<string, unknown>[] = [];
const initialized = new WeakSet<pg.PoolClient>();
const instrumented = new WeakSet<pg.PoolClient>();
const connectionPids = new WeakMap<pg.PoolClient, number>();
const flush = () => {
  const started = performance.now();
  mkdirSync(output, { recursive: true });
  writeFileSync(path.join(output, `${d9Performance ? "d9-performance" : d8Performance ? "d8-performance" : d6 ? "d6" : progressive ? "progressive-0252" : estimatedOnly ? "d5e" : lateralEnabled ? "d5" : experimentEnabled ? "d4" : statisticsEnabled ? "d3" : sequenceEnabled ? "d2" : diagnosticEnabled ? "d1" : "pilot"}-${stamp}.json`), JSON.stringify({ ...report, measurements, cases, plans,
    artifact_flush_total_ms_before_this_write: flushTotalMs, notice_processing_total_ms: noticeProcessingMs,
    ...((sequenceEnabled || statisticsEnabled || d6) ? { operation_trace: operationTrace, internal_plans: internalPlans } : {}),
  }, null, 4) + "\n");
  flushTotalMs += performance.now() - started;
};
const planFields = new Set(["Node Type", "Parent Relationship", "Subplan Name", "Relation Name", "Schema", "Alias", "Index Name", "Join Type", "Plan Rows", "Plan Width", "Startup Cost", "Total Cost", "Actual Rows", "Actual Loops", "Rows Removed by Filter", "Rows Removed by Join Filter", "Heap Fetches", "Shared Hit Blocks", "Shared Read Blocks", "Shared Dirtied Blocks", "Shared Written Blocks", "Temp Read Blocks", "Temp Written Blocks", "Sort Space Used", "Sort Space Type", "Peak Memory Usage", "Hash Batches", "Original Hash Batches", "Plans", "Plan"]);
function structuralPlan(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(structuralPlan);
  if (!value || typeof value !== "object") return value;
  return Object.fromEntries(Object.entries(value).filter(([key]) => planFields.has(key)).map(([key, item]) => [key, structuralPlan(item)]));
}
function internalStage(text: string) {
  if (text.includes("agrelli_analytics.journey_event_revisions_v1")) return "source_events_arrivals";
  if (text.includes("agrelli_analytics.observations_360")) return "capture_observations";
  if (text.includes("agrelli_journey.attribution_observations")) return "capture_attributions";
  if (text.includes("insert into agrelli_journey.analytics_fact_sets")) return "capture_factset_insert";
  if (text.includes("capture_inputs_v1")) return "capture_outer";
  if (text.includes("q_fact_items")) return "episode_facts_statement";
  if (text.includes("q_selected")) return "evidence_statement";
  if (text.includes("finalize_run_v1")) return "finalize_outer";
  if (text.includes("digest(") || text.includes("canonical_jsonb_v1")) return "hash_or_canonicalization_statement";
  return "other_hashed_statement";
}
async function initializeSequenceClient(client: pg.PoolClient) {
  if ((!sequenceEnabled && !statisticsEnabled && !d6) || initialized.has(client)) return;
  initialized.add(client);
  const pid = (await client.query("select pg_backend_pid() pid")).rows[0].pid as number;
  connectionPids.set(client, pid);
  client.on("notice", notice => {
    const message = notice.message ?? "";
    if (!message.includes("plan:")) return;
    const started = performance.now();
    try {
      const decoded = JSON.parse(message.slice(message.indexOf("{"))) as Record<string, unknown>;
      const text = typeof decoded["Query Text"] === "string" ? decoded["Query Text"] : "";
      internalPlans.push({ ...current, operation: activeStage, backend_pid: pid,
        stage: internalStage(text), statement_sha256: createHash("sha256").update(text).digest("hex"),
        duration_ms: Number(message.match(/duration: ([0-9.]+) ms/)?.[1] ?? 0),
        plan: structuralPlan(decoded), parameters: "not persisted; query text hashed and expression fields removed" });
    } catch { internalPlans.push({ ...current, backend_pid: pid, status: "notice_parse_failed_no_raw_persisted" }); }
    noticeProcessingMs += performance.now() - started;
  });
  try {
    // Official image library only. LOAD is session-local, not CREATE EXTENSION/install.
    await client.query("LOAD 'auto_explain'");
    await client.query("set auto_explain.log_min_duration=-1");
    await client.query("set auto_explain.log_nested_statements=on");
    await client.query("set auto_explain.log_analyze=on");
    await client.query("set auto_explain.log_buffers=on");
    await client.query("set auto_explain.log_timing=off");
    await client.query("set auto_explain.log_format='json'");
    await client.query("set auto_explain.log_level='notice'");
    await client.query("set log_parameter_max_length=0");
    await client.query("set log_parameter_max_length_on_error=0");
    instrumented.add(client);
    operationTrace.push({ kind: "session_instrumentation", backend_pid: pid, auto_explain: "loaded_from_existing_image", settings_scope: d6 ? "session_only; SET LOCAL in measured wrapper transactions" : "session_only; disabled outside create transaction", timing: "off", parameters: "hidden in persisted structural plans" });
  } catch (error) {
    operationTrace.push({ kind: "session_instrumentation", backend_pid: pid, auto_explain: "unavailable_or_setting_unsupported", sqlstate: error instanceof pg.DatabaseError ? error.code : "client_error", fallback: "PID/settings/stats and sanitized error location; no install" });
  }
}
async function sequenceStats() {
  if (!sequenceObserver) return null;
  await sequenceObserver.query("select pg_stat_clear_snapshot()");
  const tables = await sequenceObserver.query("select schemaname,relname,last_analyze,last_autoanalyze,n_mod_since_analyze,n_live_tup,n_dead_tup from pg_stat_user_tables where schemaname like 'agrelli_%' or schemaname='integration' order by schemaname,relname");
  const metadata = (await sequenceObserver.query("select clock_timestamp() observed_at,pg_backend_pid() observer_pid,(select count(*) from agrelli_journey.analytics_fact_sets) factset_count,(select count(*) from agrelli_journey.analytics_runs) run_count,pg_total_relation_size('agrelli_journey.analytics_fact_sets') factsets_total_bytes,(select count(*) from agrelli_journey.analytics_conversations) conversation_count")).rows[0];
  return { metadata, tables: tables.rows, statistics_note: "collector may lag; no manual ANALYZE" };
}
async function sequenceSettings(client: pg.PoolClient, stage: string) {
  if (!sequenceEnabled && !d6) return null;
  const settings = (await client.query("select pg_backend_pid() backend_pid,current_user effective_role,session_user session_role,txid_current()::text transaction_id,current_setting('transaction_isolation') isolation,current_setting('plan_cache_mode') plan_cache_mode,current_setting('jit') jit,current_setting('statement_timeout') statement_timeout,clock_timestamp() at")).rows[0];
  const trace: Record<string, unknown> = { ordinal: operationTrace.length + 1, ...current, kind: "SQL_operation", stage, settings, before: await sequenceStats() };
  operationTrace.push(trace);
  return trace;
}
const sqlStage = (sql: string) => sql.includes("capture_inputs_v1") ? "capture_inputs_sql"
  : sql.includes("finalize_run_v1") ? "finalize_sql"
    : sql.includes("q_fact_items") ? "episode_facts_sql"
      : sql.includes("q_selected") ? "evidence_sql" : null;
const d8Substitutions:Record<string,number>={};
async function functionSnapshot(schema:string){
 return (await pool.query("select p.proname,pg_get_function_identity_arguments(p.oid) signature,p.proowner::regrole::text owner,p.prosecdef,p.provolatile,p.proconfig,p.proacl::text acl,encode(sha256(convert_to(pg_get_functiondef(p.oid),'UTF8')),'hex') definition_sha256,encode(sha256(convert_to(p.prosrc,'UTF8')),'hex') body_sha256 from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname=$1 and p.prokind='f' order by p.proname,signature",[schema])).rows;
}
async function setupD8Performance(){
 expect(createHash("sha256").update(ARRAY_WALK_FUNCTION).digest("hex")).toBe(ARRAY_WALK_FUNCTION_SHA256);
 report.production_functions_before=await functionSnapshot("agrelli_journey");
 await pool.query("create schema d8_walk_harness authorization postgres");await pool.query(ARRAY_WALK_FUNCTION);
 await pool.query("revoke all on schema d8_walk_harness from public; grant usage on schema d8_walk_harness to agrelli_worker; revoke all on function d8_walk_harness.walk_arrays(bigint[],timestamptz[],text[],bigint[],bigint) from public; grant execute on function d8_walk_harness.walk_arrays(bigint[],timestamptz[],text[],bigint[],bigint) to agrelli_worker");
 report.d8_function_before=await functionSnapshot("d8_walk_harness");
 const metadata=(report.d8_function_before as Record<string,unknown>[])[0]!;
 expect(metadata.owner).toBe("postgres");expect(metadata.prosecdef).toBe(false);expect(metadata.provolatile).toBe("i");expect(metadata.proconfig).toEqual(["search_path=pg_catalog"]);expect(metadata.body_sha256).toBe(createHash("sha256").update(ARRAY_WALK_FUNCTION.split("$$")[1]!).digest("hex"));
 const roles=(await pool.query("select rolname,has_schema_privilege(oid,'d8_walk_harness','USAGE') schema_usage,has_schema_privilege(oid,'d8_walk_harness','CREATE') schema_create,has_function_privilege(oid,'d8_walk_harness.walk_arrays(bigint[],timestamptz[],text[],bigint[],bigint)','EXECUTE') function_execute from pg_roles where rolname in ('anon','authenticated','service_role','agrelli_worker') order by rolname")).rows;
 for(const role of roles){expect(role.schema_usage).toBe(role.rolname==="agrelli_worker");expect(role.schema_create).toBe(false);expect(role.function_execute).toBe(role.rolname==="agrelli_worker");}
 expect(roles.some(r=>r.rolname==="agrelli_worker")).toBe(true);
 const acl=(await pool.query("select (select nspowner::regrole::text from pg_namespace where nspname='d8_walk_harness') schema_owner,(select count(*) from pg_namespace n,lateral aclexplode(coalesce(n.nspacl,acldefault('n',n.nspowner))) a where n.nspname='d8_walk_harness' and a.grantee=0) schema_public,(select count(*) from pg_proc p,lateral aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) a where p.oid='d8_walk_harness.walk_arrays(bigint[],timestamptz[],text[],bigint[],bigint)'::regprocedure and a.grantee=0) function_public")).rows[0];
 expect(acl.schema_owner).toBe("postgres");expect(Number(acl.schema_public)).toBe(0);expect(Number(acl.function_public)).toBe(0);
 report.d8_acl=acl;
 report.d8_substitutions=d8Substitutions;
 report.candidate={kind:d9Performance?"test-only D8 walk + D9 association substitution":"test-only SQL walk substitution",function_sql_sha256:ARRAY_WALK_FUNCTION_SHA256,production_engine_versions:"retained unchanged for isolated comparison; this artifact is NOT production engine execution",primary_latency:"candidate only; no original comparison, auto_explain, EXPLAIN or work-counter probes inside measurements",roles};
}
async function connectMeasured() {
  const client = await pool.connect();
  await initializeSequenceClient(client);
  if (sequenceEnabled || d6) operationTrace.push({ kind: "connection_acquired", ordinal: operationTrace.length + 1, ...current, stage: activeStage, backend_pid: connectionPids.get(client) });
  return {
    async query(sql: string, values: unknown[] = []) {
      if (walkPerformance && ["finalize_sql","evidence_sql","episode_facts_sql"].includes(sqlStage(sql)??"")) {
        expect(sql).toContain(WALK_ORIGINAL);
        sql = d9Performance ? membershipSql(readFileSync(WALK_SOURCE_PATH,"utf8"),readFileSync(MEMBERSHIP_SOURCE_PATH,"utf8"),sql) : arrayWalkSql(readFileSync(WALK_SOURCE_PATH,"utf8"),sql);
        d8Substitutions[sqlStage(sql)!]=(d8Substitutions[sqlStage(sql)!]??0)+1;
      }
      if ((sequenceEnabled || d6) && instrumented.has(client) && sql === "set local role agrelli_worker" && (d6 || activeStage === "create_run_end_to_end"))
        await client.query("set local auto_explain.log_min_duration='100ms'");
      const stage = sqlStage(sql);
      const trace = stage ? await sequenceSettings(client, stage) : null;
      const start = performance.now(), noticeBefore = noticeProcessingMs;
      if (stage) lastStatements.push({ stage, sql, values });
      try {
        const result = await client.query(sql, values);
        if (stage) measurements.push({ ...current, stage, status: "ok", elapsed_ms: performance.now() - start, notice_processing_ms_inside: noticeProcessingMs - noticeBefore });
        return result;
      } catch (error) {
        const code = error instanceof pg.DatabaseError ? error.code : undefined;
        if (code === "57014") sqlTimeoutObserved = true;
        if (stage) measurements.push({ ...current, stage, status: code === "57014" ? "timeout" : "error", elapsed_ms: performance.now() - start, sqlstate: code });
        if (trace && error instanceof pg.DatabaseError) {
          trace.error_sqlstate = error.code;
          trace.error_context_sha256 = createHash("sha256").update(error.where ?? "").digest("hex");
          trace.error_statement_class = internalStage(error.where ?? "");
        }
        throw error;
      } finally { if (trace) trace.after = await sequenceStats(); if (stage) flush(); }
    },
    release: () => client.release(),
  };
}
async function measure<T>(stage: string, action: () => Promise<T>): Promise<T> {
  activeStage = stage;
  sqlTimeoutObserved = false;
  const trace: Record<string, unknown> | null = (sequenceEnabled || d6) ? { kind: "application_operation", ordinal: operationTrace.length + 1, ...current, stage, before: await sequenceStats() } : null;
  if (trace) operationTrace.push(trace);
  const start = performance.now(), flushBefore = flushTotalMs, noticeBefore = noticeProcessingMs;
  try {
    const result = await action();
    measurements.push({ ...current, stage, status: "ok", elapsed_ms: performance.now() - start, artifact_flush_ms_inside: flushTotalMs - flushBefore, notice_processing_ms_inside: noticeProcessingMs - noticeBefore, instrumentation: "includes nested synchronous flush and controls; not SLA" });
    return result;
  } catch (error) {
    const code = error instanceof pg.DatabaseError ? error.code : undefined;
    measurements.push({ ...current, stage, status: sqlTimeoutObserved || code === "57014" ? "timeout" : "error", elapsed_ms: performance.now() - start, sqlstate: code, artifact_flush_ms_inside: flushTotalMs - flushBefore, notice_processing_ms_inside: noticeProcessingMs - noticeBefore, instrumentation: "includes nested synchronous flush and controls; not SLA" });
    throw error;
  } finally { if (trace) trace.after = await sequenceStats(); flush(); }
}
async function worker(sql: string, values: unknown[] = []) {
  const c = await pool.connect();
  try {
    await c.query("begin isolation level repeatable read");
    await c.query("set local role agrelli_worker");
    const trace = await sequenceSettings(c, sql.includes("source_facts_v1") ? "source_facts" : "worker_setup");
    const result = await c.query(sql, values);
    if (trace) trace.after = await sequenceStats();
    await c.query("commit"); return result;
  } catch (e) { await c.query("rollback"); throw e; } finally { c.release(); }
}
async function explain(statement: Statement, analyze: boolean) {
  const client = await pool.connect(), start = performance.now();
  try {
    await client.query("begin isolation level repeatable read");
    await client.query("set local role agrelli_worker");
    const trace = await sequenceSettings(client, `explain_${analyze ? "analyze" : "estimated"}_${statement.stage}`);
    const result = await client.query(`EXPLAIN (${analyze ? "ANALYZE, BUFFERS, " : ""}FORMAT JSON) ${statement.sql}`, statement.values);
    if (trace) trace.after = await sequenceStats();
    plans.push({ ...current, stage: statement.stage, analyze, elapsed_ms: performance.now() - start, status: "ok", plan: result.rows[0]?.["QUERY PLAN"] });
  } catch (error) {
    const code = error instanceof pg.DatabaseError ? error.code : undefined;
    plans.push({ ...current, stage: statement.stage, analyze, elapsed_ms: performance.now() - start, status: code === "57014" ? "timeout" : "error", sqlstate: code });
  } finally { await client.query("rollback"); client.release(); flush(); }
}
async function configure(options: PerformanceOptions) {
  const org = randomUUID(), site = randomUUID(), binding = randomUUID(), funnel = randomUUID();
  const keys = { encryptionKey: new Uint8Array(32).fill(31), identifierKey: new Uint8Array(32).fill(47), encryptionKeyVersion: "t07.synthetic.v1", identifierKeyVersion: "v1" };
  const hash = (s: string) => createHash("sha256").update(s).digest("hex");
  await pool.query("insert into organizations(id,slug,legal_name,display_name) values($1,$2,'Synthetic T07','Synthetic T07')", [org, `t07-${org}`]);
  const connection = (await worker("select public.agrelli_provider_connection_360_v1($1,$2,$3,'us') id", [org, hash(org), hash(site)])).rows[0].id as string;
  const scope = { organizationId: org, connectionId: connection };
  await pool.query("insert into agrelli_journey.sites(organization_id,id,owner_key) values($1,$2,'t07-synthetic')", [org, site]);
  await pool.query("insert into agrelli_journey.site_connection_bindings(organization_id,id,connection_id,site_id,version,clock_domain) values($1,$2,$3,$4,'t07.v1','t07.synthetic.clock')", [org, binding, connection, site]);
  const pages = [];
  for (const route of Object.values(PERFORMANCE_PAGES)) {
    const page = { site_id: site, page_id: randomUUID(), page_version_id: randomUUID() };
    await pool.query("insert into agrelli_journey.page_definitions(organization_id,site_id,id) values($1,$2,$3)", [org, site, page.page_id]);
    await pool.query("insert into agrelli_journey.page_versions(organization_id,id,site_id,page_id,binding_id,connection_id,route_reference,identifier_key_version,catalog_version,valid_from) values($1,$2,$3,$4,$5,$6,$7,'v1','t07.v1','1999-01-01')", [org, page.page_version_id, site, page.page_id, binding, connection, fingerprint360Reference(scope, keys, "arrival_route", route)]);
    pages.push(page);
  }
  const policy = { version: "t07.v1", window_ms: 86_400_000, interval: "half_open", reentry: "first_eligible_anchor", reach: "strictly_after_anchor", time_basis: "client_occurred_at", identity_scope: "organization_connection_technical_identity_funnel" } as const;
  const config: JourneyConfiguration = {
    organization_id: org, connection_id: connection, funnel_version_id: funnel, configuration_version: "t07.v1",
    analytic_origin: "1999-01-01T00:00:00.000000Z", policy, entry_pages: pages.slice(0, 2), target_pages: [pages[2]!], known_history_gaps: [],
    retention: { version: "t07.synthetic.retention.v1", run_ttl_ms: 3_600_000, cursor_ttl_ms: 600_000 },
    versions: { ...JOURNEY_RETAINED_VERSIONS, retention: "t07.synthetic.retention.v1" },
    labels: pages.map(p => ({ page: analyticsPageKey(p), label: "Synthetic T07" })), investigator_catalog: ANALYTICS_INVESTIGATOR_CATALOG,
  };
  await pool.query("insert into agrelli_journey.analytics_configurations(organization_id,id,connection_id,configuration) values($1,$2,$3,$4)", [org, funnel, connection, config]);
  const dependencies: JourneyStorageDependencies = { authorize: async () => ({ organization_id: org }), connect: connectMeasured };
  let bytes = 0, deliveries = 0;
  await measure("ingestion_total", async () => {
    const c = await connectMeasured();
    try {
      const repo = new PostgresFingerprint360Repository(c, "v1");
      const started = performance.now();
      for (const delivery of performanceDeliveries(options)) {
        if (performance.now() - started > 120_000) throw new Error("ingestion_budget_exceeded");
        bytes += Buffer.byteLength(delivery.body); deliveries++;
        const r = await ingestFingerprint360(repo, performanceIngressInput(delivery, { ...scope, ...keys }, binding));
        if (r.status !== "processed") throw new Error(`synthetic_ingestion_${r.failureCode}`);
      }
    } finally { c.release(); }
  });
  const knownAt = (await pool.query("select to_char(clock_timestamp() at time zone 'UTC','YYYY-MM-DD\"T\"HH24:MI:SS.US\"Z\"') t")).rows[0].t as string;
  const query: AnalyticsQuery = { contract_version: "agrelli.journey.analytics.v1", connection_id: connection, funnel_version_id: funnel,
    cohort: performanceCohort(options), as_of: knownAt, knowledge_mode: "as_known", policy,
    entry_pages: config.entry_pages, target_pages: config.target_pages, attribution: "entry_client_declared", relation: "eventual_reach", filters: [] };
  return { org, config, dependencies, query, input_body_bytes: bytes, deliveries };
}

((enabled || sequenceEnabled) ? it : it.skip)("T07 bounded pilot/sequence — diagnostics, not a 250k or p95 acceptance", async () => {
  const before = hashes(), started = performance.now();
  report = {
    fixture_scope: "synthetic_only", state: "running", started_at: new Date().toISOString(), source_hashes_before: before,
    experiment: d9Performance ? "D8+D9-test-only-chain1000" : d8Performance ? "D8-test-only-chain1000" : d6 ? "D6-post0252-chain1000" : progressive ? "0252-progressive" : sequenceEnabled ? "D2" : "pilot",
    requested_stages: stages, runtime_statement_guard_ms:10000, runtime_helper_guard_ms:15000,
    escalation_limits: progressive ? { query_ms:2000,evidence_ms:1000, database_bytes:536870912,node_rss_bytes:1073741824,host_free_ram_bytes_min:1073741824,retained_document_bytes:33554432 } : null,
    query_timeout_ms: 30_000, ingestion_budget_ms_per_case: 120_000, total_budget_ms: (sequenceEnabled || progressive) ? 480_000 : 600_000,
    samples_per_operation: 1, percentile_claim: "none", cache_state: "first_operation_after_ingestion; OS cache not cold",
    authority: "synthetic trusted dependencies through dispatchAnalytics; no real session/browser/HTTP",
    machine: { cpu_model: cpus()[0]?.model, logical_cpus: cpus().length, ram_bytes: totalmem(), free_ram_bytes: freemem(), platform: platform(), kernel: release(), node: process.version },
    container: process.env.TEST_DB_CONTAINER,
    synchronous_flush_methodology: "measured separately per external operation; external duration includes controls/flush/notice parsing and is not SLA",
  }; flush();
  let stop: string | null = null;
  const escalationBlocks:string[]=[];report.escalation_blocks=escalationBlocks;
  try {
    if (sequenceEnabled) {
      const previous = JSON.parse(readFileSync(path.join(output, "d1-2026-10-02T23-05-45-635Z-2706171.json"), "utf8")) as { source_hashes_after: Record<string, string> };
      report.environment_delta_since_D1 = {
        changed_files: Object.keys(before).filter(file => previous.source_hashes_after[file] !== before[file]),
        migration_0249_B: "present in frozen baseline; no conversation fixtures created by T07",
        inference: "schema delta plus added diagnostics; not identical environment to D1/pilot",
      };
      sequenceObserver = new pg.Client(databaseConnection);
      await sequenceObserver.connect();
    }
    if (d6) {
      sequenceObserver = new pg.Client(databaseConnection);
      await sequenceObserver.connect();
      report.diagnostic_limits = { nested_plan_min_duration_ms:100, timing:false, additional_explain_count:0, manual_analyze:false, exclusive_cost_claim:false, note:"Nested timings overlap; source probe is separate from capture; structural plans only, Query Text hashed, no bindings persisted" };
    }
    if(walkPerformance)await setupD8Performance();
    report.pg = (await pool.query("select version() version,current_setting('shared_buffers') shared_buffers,current_setting('work_mem') work_mem,current_setting('max_parallel_workers_per_gather') max_parallel_workers_per_gather,current_setting('jit') jit,current_setting('statement_timeout') statement_timeout")).rows[0];
    outer: for (const arrivals of (sequenceEnabled ? [100, 500] : stages)) for (const distribution of ((d6 || walkPerformance) ? ["long_chain"] as const : ["uniform", "skew", "long_chain"] as const)) {
      if (performance.now() - started > ((sequenceEnabled || progressive) ? 360_000 : 480_000)) { stop = "total_budget_before_case"; break outer; }
      current = { scenario: distribution, arrivals };
      lastStatements = [];
      const options: PerformanceOptions = { seed: `pilot-${distribution}-${arrivals}`, arrivals, identities: distribution === "long_chain" ? 1 : 10, distribution, revisionEvery: 5, replayEvery: 7 };
      const record: Record<string, unknown> = { ...current, expected: performanceManifest(options) };
      cases.push(record); flush();
      const index = measurements.length;
      try {
        const f = await configure(options);
        record.input_body_bytes = f.input_body_bytes; record.deliveries_attempted = f.deliveries;
        const sourceSql = "with s as materialized (select agrelli_journey.source_facts_v1($1::uuid,$2::uuid,$3::timestamptz) doc) select octet_length(doc::text) source_serialized_bytes,jsonb_array_length(doc->'events') event_revision_rows,jsonb_array_length(doc->'arrivals') arrival_revision_rows,(select count(distinct a->>'arrival_id') from jsonb_array_elements(doc->'arrivals') a) distinct_arrivals from s";
        const sourceArgs = [f.org, f.query.connection_id, f.query.as_of];
        lastStatements.push({ stage: "source_json_and_cardinality", sql: sourceSql, values: sourceArgs });
        record.source = (await measure("source_json_and_cardinality", () => worker(sourceSql, sourceArgs))).rows[0];
        expect(Number((record.source as Record<string, unknown>).distinct_arrivals)).toBe(arrivals);
        const result = await measure("create_run_end_to_end", async () => {
          const response = await dispatchAnalytics({ operation: "execute", query: f.query }, f.dependencies);
          if (!response.ok) throw new Error(response.code);
          return analyticsResultSchema.parse(response.value);
        });
        record.result_serialized_bytes = Buffer.byteLength(JSON.stringify(result));
        if(walkPerformance)record.candidate_run={fact_digest:result.run.inputs.digest,result_digest:result.run.result_digest,versions:result.run.versions,classification:d9Performance?"test-only D8+D9; versions unchanged, not production":"test-only substituted walk; versions intentionally unchanged, not a production claim"};
        const reference = referencePerformanceEpisodes(performanceDeliveries(options)).filter(e =>
          Date.parse(e.started_at) >= Date.parse(f.query.cohort.from) && Date.parse(e.started_at) < Date.parse(f.query.cohort.to));
        expect(result.totals.episodes_total).toBe(reference.length);
        expect(result.totals.matured_reached).toBe(reference.filter(e => e.reached).length);
        record.correctness = { unfiltered_reference_episodes: reference.length, unfiltered_reference_reached: reference.filter(e => e.reached).length, matched: true };
        record.retained = (await pool.query("select octet_length(content::text) serialized_bytes,octet_length((content->'source_document')::text) source_document_serialized_bytes,pg_column_size(content) stored_column_bytes,jsonb_array_length(content->'observations') retained_observations,jsonb_array_length(content->'lineage') retained_lineage,jsonb_array_length(content->'attributions') retained_attributions,expires_at-created_at retention_interval,pg_total_relation_size('agrelli_journey.analytics_fact_sets') cumulative_relation_bytes from agrelli_journey.analytics_fact_sets where organization_id=$1 and id=$2", [f.org, result.run.inputs.fact_set_id])).rows[0];
        if (d6) {
          record.component_footprint = (await pool.query(`select component,
            octet_length(value::text) serialized_bytes,
            case when jsonb_typeof(value)='array' then jsonb_array_length(value) end array_items
            from agrelli_journey.analytics_fact_sets f
            cross join lateral (values
              ('source_document',f.content->'source_document'),
              ('source_events',f.content->'source_document'->'events'),
              ('source_arrivals',f.content->'source_document'->'arrivals'),
              ('observations',f.content->'observations'),
              ('lineage',f.content->'lineage'),
              ('attributions',f.content->'attributions')) parts(component,value)
            where f.organization_id=$1 and f.id=$2 order by component`,
          [f.org, result.run.inputs.fact_set_id])).rows;
          record.component_footprint_note = "Serialized component bytes overlap source_document children; not exclusive storage sizes. No values or payload persisted.";
        }
        const request = { run_id: result.run.run_id, selection: { kind: "all" }, limit: 5, cursor: null };
        const page = await measure("evidence_first_end_to_end", async () => {
          const r = await dispatchAnalytics({ operation: "evidence", request }, f.dependencies);
          if (!r.ok) throw new Error(r.code); return analyticsEvidencePageSchema.parse(r.value);
        });
        expect(page.matched_total).toBe(reference.length);
        if (page.next_cursor) await measure("evidence_cursor_end_to_end", async () => {
          const r = await dispatchAnalytics({ operation: "evidence", request: { ...request, cursor: page.next_cursor } }, f.dependencies);
          if (!r.ok) throw new Error(r.code);
          const p = analyticsEvidencePageSchema.parse(r.value);
          expect(p.matched_total).toBe(page.matched_total);
          expect(p.items.some(i => page.items.some(j => j.episode_id === i.episode_id))).toBe(false);
          return p;
        });
        if (page.items[0]) await measure("episode_facts_end_to_end", async () => {
          const r = await dispatchAnalytics({ operation: "episode_facts", request: { run_id: result.run.run_id, episode_id: page.items[0]!.episode_id, limit: 5, cursor: null } }, f.dependencies);
          if (!r.ok) throw new Error(r.code); return analyticsEpisodeFactsResponseSchema.parse(r.value);
        });
        await measure("replay_run_end_to_end", async () => { expect(await replayJourneyRun(result.run.run_id, f.dependencies)).toEqual(result); });
        record.status = "semantic_checks_passed";
        // Total ingestion is not a user query SLA; report it independently.
        const excessive = measurements.slice(index).filter(m => m.stage !== "ingestion_total" && m.elapsed_ms > (progressive && /evidence|episode_facts/.test(m.stage) ? 1000 : 2000));
        for(const measurement of (walkPerformance ? excessive : excessive.slice(0,1))){const reason=`query_gate:${distribution}:${arrivals}:${measurement.stage}`;stop ??= reason;escalationBlocks.push(reason);}
        if(walkPerformance)record.stage_gate_results=measurements.slice(index).filter(m=>m.stage!=="ingestion_total").map(m=>({stage:m.stage,elapsed_ms:m.elapsed_ms,limit_ms:/evidence|episode_facts/.test(m.stage)?1000:2000,passed:m.elapsed_ms<=(/evidence|episode_facts/.test(m.stage)?1000:2000)}));
        if(progressive){
          const resources={database_bytes:Number((await pool.query("select pg_database_size(current_database()) bytes")).rows[0].bytes),node_rss_bytes:process.memoryUsage().rss,host_free_ram_bytes:freemem(),loadavg:loadavg(),retained_document_bytes:Number((record.retained as Record<string,unknown>).serialized_bytes)};
          record.resources=resources;
          if(resources.database_bytes>536870912||resources.node_rss_bytes>1073741824||resources.host_free_ram_bytes<1073741824||resources.retained_document_bytes>33554432){const reason=`resource_gate:${distribution}:${arrivals}`;stop=reason;escalationBlocks.push(reason);}
        }
      } catch (error) {
        stop = `operation_failed:${distribution}:${arrivals}:${activeStage}`;
        record.status = "failed";
        // Do not serialize arbitrary SQL/provider errors or payloads.
        record.failure_kind = error instanceof pg.DatabaseError ? error.code
          : error instanceof Error && ["invalid_query", "forbidden", "not_found", "unavailable", "run_expired", "cursor_expired", "invalid_cursor", "ingestion_budget_exceeded"].includes(error.message)
            ? error.message : "application_or_assertion_failure";
        if (error instanceof pg.DatabaseError) record.failure_constraint = error.constraint;
      }
      // At most one estimated+actual plan for the captured aggregate. No unbounded repeats.
      const aggregate = lastStatements.find(s => s.stage === "finalize_sql")
        ?? lastStatements.find(s => s.stage === "capture_inputs_sql") ?? lastStatements[0];
      if (aggregate && !progressive) { await explain(aggregate, false); await explain(aggregate, true); }
      if (plans.some(p => p.status !== "ok")) stop ??= "plan_failed";
      flush();
      if (stop && (!progressive || record.status === "failed" || stop.startsWith("resource_gate") || arrivals === 1000 || distribution === "long_chain")) break outer;
    }
  } finally {
    if (sequenceObserver) { await sequenceObserver.end(); sequenceObserver = null; }
    if(walkPerformance && report.d8_function_before){
      report.production_functions_after=await functionSnapshot("agrelli_journey");
      report.d8_function_after=await functionSnapshot("d8_walk_harness");
      report.production_functions_unchanged=JSON.stringify(report.production_functions_before)===JSON.stringify(report.production_functions_after);
      report.d8_function_unchanged=JSON.stringify(report.d8_function_before)===JSON.stringify(report.d8_function_after);

    }
    const after = hashes();
    report = { ...report, state: "finished", stop_reason: stop, elapsed_ms: performance.now() - started, source_hashes_after: after, source_hashes_unchanged: JSON.stringify(before) === JSON.stringify(after), p95_or_250k_proven: false };
    flush();
    expect(after).toEqual(before);
    if(walkPerformance && report.d8_function_before){expect(report.production_functions_after).toEqual(report.production_functions_before);expect(report.d8_function_after).toEqual(report.d8_function_before);}
  }
  expect(stop, "Pilot stopped; see sanitized T07 artifact. No scale acceptance.").toBeNull();
}, (sequenceEnabled || progressive) ? 480_000 : 600_000);

/** D1 preserves candidate SQL and caller arguments. Session controls only;
 * the six automatic calls do not replay the original pilot's SPI history. */
(diagnosticEnabled ? it : it.skip)("T07 D1 — fixed backend, capture rollback, session plan modes", async () => {
  const started = performance.now(), before = hashes();
  const options: PerformanceOptions = { seed: "pilot-long_chain-500", arrivals: 500, identities: 1, distribution: "long_chain", revisionEvery: 5, replayEvery: 7 };
  current = { scenario: "D1_long_chain", arrivals: 500 };
  const calls: Record<string, unknown>[] = [];
  report = {
    experiment: "D1", state: "running", started_at: new Date().toISOString(), total_budget_ms: 480_000,
    sql_timeout_ms: 30_000, source_hashes_before: before, fixture: performanceManifest(options), calls,
    inference_limit: "controlled session variants, not original pilot SPI sequence; no p95 or scale claim",
    container: process.env.TEST_DB_CONTAINER,
  }; flush();
  const target = new pg.Client(databaseConnection);
  let connected = false;
  try {
    const f = await configure(options);
    report.input_body_bytes = f.input_body_bytes;
    report.deliveries_attempted = f.deliveries;
    const sourceSql = "with s as materialized (select agrelli_journey.source_facts_v1($1::uuid,$2::uuid,$3::timestamptz) doc) select octet_length(doc::text) serialized_bytes,jsonb_array_length(doc->'events') snapshot_rows,jsonb_array_length(doc->'arrivals') arrival_revision_rows,(select count(distinct a->>'arrival_id') from jsonb_array_elements(doc->'arrivals') a) distinct_arrivals from s";
    report.source = (await measure("source_observer_connection", () => worker(sourceSql, [f.org, f.query.connection_id, f.query.as_of]))).rows[0];
    const sql = "select agrelli_journey.capture_inputs_v1($1::uuid,$2::uuid,$3::jsonb) result";
    const args = [f.org, f.config.funnel_version_id, JSON.stringify(f.query)];
    report.capture_sql_sha256 = createHash("sha256").update(sql).digest("hex");
    report.capture_arguments_sha256 = createHash("sha256").update(JSON.stringify(args)).digest("hex");
    report.knowledge_cutoff = f.query.as_of;
    async function observe() {
      const c = await pool.connect();
      try {
        await c.query("select pg_stat_clear_snapshot()");
        const tables = await c.query("select schemaname,relname,last_analyze,last_autoanalyze,n_mod_since_analyze,n_live_tup,n_dead_tup from pg_stat_user_tables where schemaname like 'agrelli_%' or schemaname='integration' order by schemaname,relname");
        const metadata = (await c.query("select clock_timestamp() observed_at,pg_backend_pid() observer_pid,(select count(*) from agrelli_journey.analytics_fact_sets where organization_id=$1) factset_count,(select count(*) from agrelli_journey.analytics_runs where organization_id=$1) run_count,pg_total_relation_size('agrelli_journey.analytics_fact_sets') factset_total_relation_bytes,pg_relation_size('agrelli_journey.analytics_fact_sets') factset_heap_bytes,pg_indexes_size('agrelli_journey.analytics_fact_sets') factset_index_bytes,pg_database_size(current_database()) database_bytes", [f.org])).rows[0];
        expect(Number(metadata.factset_count)).toBe(0);
        expect(Number(metadata.run_count)).toBe(0);
        return { metadata, tables: tables.rows, statistics_note: "collector statistics may lag; no manual ANALYZE or global setting changes" };
      } finally { c.release(); }
    }
    await target.connect(); connected = true;
    const pid = (await target.query("select pg_backend_pid() pid")).rows[0].pid;
    report.target_backend_pid = pid;
    report.pg = (await target.query("select version() version,current_setting('shared_buffers') shared_buffers,current_setting('work_mem') work_mem,current_setting('jit') jit,current_setting('plan_cache_mode') plan_cache_mode")).rows[0];
    for (const [offset, mode] of ["auto", "auto", "auto", "auto", "auto", "auto", "force_custom_plan", "force_generic_plan"].entries()) {
      if (performance.now() - started > 420_000) throw new Error("diagnostic_total_budget_before_call");
      const call: Record<string, unknown> = { ordinal: offset + 1, requested_mode: mode, before: await observe() };
      calls.push(call); flush();
      await target.query("begin isolation level repeatable read");
      try {
        await target.query("select set_config('plan_cache_mode',$1,true)", [mode]);
        await target.query("set local role agrelli_worker");
        const settings = (await target.query("select pg_backend_pid() backend_pid,current_user effective_role,session_user session_role,txid_current()::text transaction_id,current_setting('transaction_isolation') isolation,current_setting('plan_cache_mode') plan_cache_mode,current_setting('jit') jit,current_setting('statement_timeout') statement_timeout,current_setting('lock_timeout') lock_timeout,clock_timestamp() measured_at")).rows[0];
        expect(settings.backend_pid).toBe(pid);
        expect(settings.effective_role).toBe("agrelli_worker");
        expect(settings.plan_cache_mode).toBe(mode);
        call.settings = settings;
        const begin = performance.now();
        let captured;
        try {
          captured = await target.query(sql, args);
          call.elapsed_ms = performance.now() - begin;
          call.status = "ok";
        } catch (error) {
          call.elapsed_ms = performance.now() - begin;
          call.sqlstate = error instanceof pg.DatabaseError ? error.code : "client_error";
          call.status = error instanceof pg.DatabaseError && error.code === "57014" ? "timeout" : "error";
          if (call.status !== "timeout") throw error;
        }
        if (captured) {
          const manifest = captured.rows[0]?.result as { fact_set_id: string; digest: string; expires_at: string; created_at: string };
          expect(manifest.fact_set_id).toBeTruthy();
          call.fact_digest = manifest.digest;
          call.retention = { created_at: manifest.created_at, expires_at: manifest.expires_at };
          // Harness-only observer privilege in this transaction AFTER timed capture.
          // The captured function still ran with the exact worker role above.
          await target.query("reset role");
          call.footprint_in_transaction = (await target.query("select (select count(*) from agrelli_journey.analytics_fact_sets where organization_id=$1) factset_count,octet_length(content::text) retained_serialized_bytes,octet_length((content->'source_document')::text) source_document_serialized_bytes,pg_column_size(content) stored_column_bytes,jsonb_array_length(content->'observations') retained_observations,jsonb_array_length(content->'lineage') retained_lineage,jsonb_array_length(content->'attributions') retained_attributions,pg_total_relation_size('agrelli_journey.analytics_fact_sets') factset_total_relation_bytes,pg_relation_size('agrelli_journey.analytics_fact_sets') factset_heap_bytes,pg_indexes_size('agrelli_journey.analytics_fact_sets') factset_index_bytes from agrelli_journey.analytics_fact_sets where organization_id=$1 and id=$2", [f.org, manifest.fact_set_id])).rows[0];
          expect(Number((call.footprint_in_transaction as Record<string, unknown>).factset_count)).toBe(1);
        }
      } finally {
        await target.query("rollback");
        call.after = await observe();
        call.rollback_confirmed = true;
        call.backend_pid_after = (await target.query("select pg_backend_pid() pid")).rows[0].pid;
        expect(call.backend_pid_after).toBe(pid);
        flush();
      }
    }
    const successful = calls.filter(c => c.status === "ok");
    expect(successful.length).toBeGreaterThan(0);
    expect(new Set(successful.map(c => c.fact_digest)).size).toBe(1);
    report.status = "controlled_sequence_completed; timeouts_remain_diagnostic_results";
  } finally {
    if (connected) await target.end();
    const after = hashes();
    report = { ...report, state: "finished", elapsed_ms: performance.now() - started, source_hashes_after: after, source_hashes_unchanged: JSON.stringify(before) === JSON.stringify(after), p95_or_250k_proven: false };
    flush();
    expect(after).toEqual(before);
  }
}, 480_000);

(statisticsEnabled ? it : it.skip)("T07 D3 — frozen statistics, existing/new session, four captures", async () => {
  const started = performance.now(), before = hashes();
  const relations = [
    ...["event", "identity", "device", "network", "geo", "signal", "velocity", "provider_seen", "context_claim", "identifier_claim"].map(x => `agrelli_identity.${x}_observations`),
    "agrelli_identity.fingerprint_context_snapshots",
    ...["source_records", "extraction_runs", "payload_artifacts", "field_catalog"].map(x => `agrelli_source.${x}`),
    ...["arrivals", "arrival_context_revisions", "arrival_page_sources", "site_connection_bindings", "page_versions", "attribution_observations", "analytics_configurations", "analytics_fact_sets"].map(x => `agrelli_journey.${x}`),
    "integration.provider_connections",
  ];
  const calls: Record<string, unknown>[] = [], checkpoints: Record<string, unknown>[] = [];
  report = { experiment: "D3", state: "running", source_hashes_before: before, calls, checkpoints, relations,
    total_budget_ms: 480000, query_timeout_ms: 30000, percentile_claim: "none", container: process.env.TEST_DB_CONTAINER,
    inference_limit: "controlled stale/fresh statistics; ANALYZE also invalidates plans; not exact D2 reproduction" };
  const observer = new pg.Client(databaseConnection), existing = new pg.Client(databaseConnection);
  await observer.connect(); await existing.connect();
  async function snapshot() {
    await observer.query("select pg_stat_clear_snapshot()");
    const tables = (await observer.query("select s.schemaname,s.relname,s.last_analyze,s.last_autoanalyze,s.n_mod_since_analyze,s.n_live_tup,c.reltuples,c.relpages,c.reloptions from pg_stat_user_tables s join pg_class c on c.oid=s.relid where (s.schemaname||'.'||s.relname)=any($1::text[]) order by s.schemaname,s.relname", [relations])).rows;
    const statistics = (await observer.query("select schemaname,tablename,attname,null_frac,avg_width,n_distinct,correlation from pg_stats where (schemaname||'.'||tablename)=any($1::text[]) order by schemaname,tablename,attname", [relations])).rows;
    const maintenance = (await observer.query("select pid,relid::regclass::text relation from pg_stat_progress_vacuum where relid=any($1::regclass[]) union all select pid,relid::regclass::text from pg_stat_progress_analyze where relid=any($1::regclass[])", [relations])).rows;
    const meta = (await observer.query("select clock_timestamp() observed_at,pg_backend_pid() observer_pid,(select count(*) from agrelli_journey.analytics_fact_sets) factsets,(select count(*) from agrelli_journey.analytics_runs) runs")).rows[0];
    expect(maintenance).toEqual([]); expect(Number(meta.factsets)).toBe(0); expect(Number(meta.runs)).toBe(0);
    return { tables, statistics, maintenance, meta };
  }
  const timestamps = (s: Awaited<ReturnType<typeof snapshot>>) => JSON.stringify(s.tables.map(t => [t.schemaname,t.relname,t.last_analyze,t.last_autoanalyze]));
  let frozen = "";
  async function checkpoint(label: string, analyze: boolean) {
    const prior = await snapshot();
    if (analyze) {
      for (const relation of relations) await observer.query(`analyze ${relation}`);
      await observer.query("select pg_stat_force_next_flush()");
    }
    const after = await snapshot();
    if (!analyze && frozen) expect(timestamps(after)).toBe(frozen);
    frozen = timestamps(after); checkpoints.push({ label, analyze, before: prior, after }); flush();
  }
  type Fixture = Awaited<ReturnType<typeof configure>>;
  const sql = "select agrelli_journey.capture_inputs_v1($1::uuid,$2::uuid,$3::jsonb) result";
  async function capture(f: Fixture, client: pg.Client, condition: string) {
    if (performance.now() - started > 440000) throw new Error("D3_budget_before_capture");
    const pre = await snapshot(); expect(timestamps(pre)).toBe(frozen);
    // pg.Client and PoolClient share query/on interfaces; no release path is used here.
    await initializeSequenceClient(client as unknown as pg.PoolClient);
    const args = [f.org, f.config.funnel_version_id, JSON.stringify(f.query)];
    const call: Record<string, unknown> = { condition, before: pre, arguments_sha256: createHash("sha256").update(JSON.stringify(args)).digest("hex") };
    calls.push(call); activeStage = condition;
    await client.query("begin isolation level repeatable read");
    try {
      await client.query("set local plan_cache_mode=auto");
      if (instrumented.has(client as unknown as pg.PoolClient)) await client.query("set local auto_explain.log_min_duration='100ms'");
      await client.query("set local role agrelli_worker");
      call.settings = (await client.query("select pg_backend_pid() backend_pid,current_user effective_role,txid_current()::text transaction_id,current_setting('plan_cache_mode') plan_cache_mode,current_setting('jit') jit,current_setting('transaction_isolation') isolation,clock_timestamp() at")).rows[0];
      const begin = performance.now(), noticeBefore = noticeProcessingMs;
      let captured;
      try { captured = await client.query(sql, args); call.status = "ok"; }
      catch (error) {
        call.status = error instanceof pg.DatabaseError && error.code === "57014" ? "timeout" : "error";
        call.sqlstate = error instanceof pg.DatabaseError ? error.code : "client_error";
        call.error_statement_class = error instanceof pg.DatabaseError ? internalStage(error.where ?? "") : null;
        if (call.status !== "timeout") throw error;
      } finally { call.elapsed_ms = performance.now() - begin; call.notice_processing_ms_inside = noticeProcessingMs - noticeBefore; }
      if (captured) {
        const result = captured.rows[0].result; call.fact_digest = result.digest;
        await client.query("reset role");
        call.footprint = (await client.query("select (select count(*) from agrelli_journey.analytics_fact_sets) factsets,octet_length(content::text) retained_bytes,octet_length((content->'source_document')::text) source_bytes,pg_column_size(content) stored_bytes from agrelli_journey.analytics_fact_sets where id=$1", [result.fact_set_id])).rows[0];
        expect(Number((call.footprint as { factsets: string }).factsets)).toBe(1);
      }
    } finally {
      await client.query("rollback"); call.after = await snapshot();
      expect(timestamps(call.after as Awaited<ReturnType<typeof snapshot>>)).toBe(frozen);
      call.rollback_confirmed = true; flush();
    }
  }
  try {
    report.original_relation_state = await snapshot();
    for (const relation of relations) await observer.query(`alter table ${relation} set (autovacuum_enabled=false)`);
    const fixtures: Fixture[] = [];
    for (const distribution of ["uniform", "skew", "long_chain"] as const) {
      current = { scenario: distribution, arrivals: 100 };
      fixtures.push(await configure({ seed: `pilot-${distribution}-100`, arrivals: 100, identities: distribution === "long_chain" ? 1 : 10, distribution, revisionEvery: 5, replayEvery: 7 }));
    }
    await checkpoint("after_three_100_reference", true);
    for (const [i, f] of fixtures.entries()) { current = { scenario: `warmup_${i+1}`, arrivals: 100 }; await capture(f, existing, "warmup"); expect(calls.at(-1)?.status).toBe("ok"); }
    for (const distribution of ["uniform", "skew", "long_chain"] as const) {
      current = { scenario: distribution, arrivals: 500 };
      const f = await configure({ seed: `pilot-${distribution}-500`, arrivals: 500, identities: distribution === "long_chain" ? 1 : 10, distribution, revisionEvery: 5, replayEvery: 7 });
      if (distribution !== "long_chain") { await capture(f, existing, "warmup"); expect(calls.at(-1)?.status).toBe("ok"); continue; }
      for (const phase of ["stale", "fresh"]) {
        await checkpoint(phase, phase === "fresh");
        await capture(f, existing, `${phase}_existing_auto`);
        const fresh = new pg.Client(databaseConnection); await fresh.connect();
        try { await capture(f, fresh, `${phase}_new_auto`); } finally { await fresh.end(); }
      }
    }
    const targets = calls.filter(c => c.condition !== "warmup");
    expect(targets).toHaveLength(4); expect(new Set(targets.map(c => c.arguments_sha256)).size).toBe(1);
    expect(new Set(targets.filter(c => c.status === "ok").map(c => c.fact_digest)).size).toBeLessThanOrEqual(1);
    report.status = "four_capture_matrix_completed_including_timeouts";
  } finally {
    await existing.end(); await observer.end();
    const after = hashes(); report = { ...report, state: "finished", elapsed_ms: performance.now()-started, source_hashes_after: after, source_hashes_unchanged: JSON.stringify(before)===JSON.stringify(after), p95_or_250k_proven: false }; flush(); expect(after).toEqual(before);
  }
}, 480000);

((experimentEnabled || lateralEnabled) ? it : it.skip)("T07 D4/D5 — same-fact original/materialized metadata comparison", async () => {
  const started = performance.now(), before = hashes();
  const prepared = captureExperimentSql(readFileSync(CAPTURE_MIGRATION, "utf8"));
  const q = lateralEnabled ? { ...prepared, variant: prepared.variantLateral, equality: prepared.equalityLateral } : prepared;
  const comparisons: Record<string, unknown>[] = [], edges: Record<string, unknown>[] = [], checkpoints: unknown[] = [];
  report = { experiment: estimatedOnly ? "D5-estimated-only" : lateralEnabled ? "D5" : "D4", state: "running", source_hashes_before: before, comparisons, edges, checkpoints,
    machine: { cpu: cpus()[0]?.model, logical_cpus: cpus().length, ram_bytes: totalmem(), free_ram_bytes: freemem(), loadavg: loadavg() },
    budgets: { total_ms: 480000, statement_ms: 30000, ingestion_case_ms: 120000 }, container: process.env.TEST_DB_CONTAINER,
    inference: "standalone fixed statement under function owner/config approximates SPI; execution order and warmed cache confound latency; no SLA" };
  const d3 = JSON.parse(readFileSync(path.join(output, "d3-2026-10-03T00-00-17-970Z-3183819.json"), "utf8"));
  report.environment_delta_since_D3 = Object.keys(before).filter(k => d3.source_hashes_after[k] !== before[k]);
  const c = new pg.Client(databaseConnection); await c.connect();
  const relations = [
    ...["event", "identity", "device", "network", "geo", "signal", "velocity", "provider_seen", "context_claim", "identifier_claim"].map(x => `agrelli_identity.${x}_observations`),
    "agrelli_identity.fingerprint_context_snapshots",
    ...["source_records", "extraction_runs", "payload_artifacts", "field_catalog"].map(x => `agrelli_source.${x}`),
    ...["arrivals", "arrival_context_revisions", "arrival_page_sources", "site_connection_bindings", "page_versions", "attribution_observations", "analytics_configurations", "analytics_fact_sets"].map(x => `agrelli_journey.${x}`), "integration.provider_connections",
  ];
  async function snapshot() {
    await c.query("select pg_stat_clear_snapshot()");
    const tables = (await c.query("select s.schemaname,s.relname,s.last_analyze,s.last_autoanalyze,s.n_live_tup,s.n_mod_since_analyze,p.reltuples,p.relpages,p.reloptions from pg_stat_user_tables s join pg_class p on p.oid=s.relid where (s.schemaname||'.'||s.relname)=any($1::text[]) order by s.schemaname,s.relname", [relations])).rows;
    const maintenance = (await c.query("select pid,relid::regclass::text relation from pg_stat_progress_vacuum where relid=any($1::regclass[]) union all select pid,relid::regclass::text from pg_stat_progress_analyze where relid=any($1::regclass[])", [relations])).rows;
    const counts = (await c.query("select (select count(*) from agrelli_journey.analytics_fact_sets) factsets,(select count(*) from agrelli_journey.analytics_runs) runs")).rows[0];
    expect(maintenance).toEqual([]); expect(Number(counts.factsets)).toBe(0); expect(Number(counts.runs)).toBe(0);
    return { tables, maintenance, counts, loadavg: loadavg(), at: new Date().toISOString() };
  }
  let frozen = "";
  const stampStats = (s: Awaited<ReturnType<typeof snapshot>>) => JSON.stringify(s.tables.map(t => [t.schemaname,t.relname,t.last_analyze,t.last_autoanalyze]));
  async function analyze(label: string) {
    const prior = await snapshot();
    for (const r of relations) await c.query(`analyze ${r}`);
    await c.query("select pg_stat_force_next_flush()");
    const after = await snapshot(); frozen = stampStats(after); checkpoints.push({ label, before: prior, after }); flush();
  }
  const functionInfo = (await c.query("select r.rolname owner,p.prosecdef,p.proconfig from pg_proc p join pg_roles r on r.oid=p.proowner where p.oid='agrelli_journey.capture_inputs_v1(uuid,uuid,jsonb)'::regprocedure")).rows[0];
  expect(functionInfo.owner).toBe("agrelli_fingerprint_owner"); expect(functionInfo.prosecdef).toBe(true);
  expect(functionInfo.proconfig).toContain("search_path=pg_catalog, agrelli_journey, extensions"); expect((functionInfo.proconfig as string[]).map(x => x.toLowerCase())).toContain("timezone=utc");
  report.function_context = functionInfo;
  async function ownerContext() {
    await c.query("set local role agrelli_fingerprint_owner");
    await c.query("set local search_path=pg_catalog,agrelli_journey,extensions"); await c.query("set local timezone='UTC'");
    return (await c.query("select pg_backend_pid() pid,current_user role,current_setting('search_path') search_path,current_setting('TimeZone') timezone,current_setting('plan_cache_mode') plan_cache_mode,current_setting('jit') jit,txid_current()::text transaction_id")).rows[0];
  }
  async function execution(sql: string, bindings: readonly string[], label: string, mutation?: () => Promise<void>) {
    if (performance.now()-started > 440000) throw new Error("D4_budget_before_statement");
    await c.query("begin isolation level repeatable read");
    const row: Record<string, unknown> = { label };
    try {
      if (mutation) await mutation();
      row.context = await ownerContext();
      const plan = await c.query(`explain (format json, verbose true) ${sql}`, [...bindings]);
      row.estimated_plan = structuralPlan(plan.rows[0]["QUERY PLAN"]);
      if (lateralEnabled && label === "old_long_chain_variant") {
        const { checks, correlatedChecks, nodeChecks, sourceAliases, outerEventPlan } = capturePlanCorrelation(plan.rows[0]["QUERY PLAN"]);
        const barrierSource = (q.variant.match(/join lateral/g) ?? []).length === 3 && (q.variant.match(/offset 0/g) ?? []).length === 3;
        row.source_aliases_from_plan = sourceAliases;
        row.parameterized_id_probe_gate = checks;
        row.correlated_id_and_org_gate = correlatedChecks;
        row.barrier_source_three_laterals_offset_zero = barrierSource;
        row.outer_event_function_scan_present = outerEventPlan;
        row.gate_revision = "ID+organization correlation across IndexCond/Filter/RecheckCond; PK lookup remains separately reported, not required for this bounded diagnostic";
        row.probe_node_checks = nodeChecks;
        comparisons.at(-1)!.candidate_estimated = row;
        comparisons.at(-1)!.probe_gate = checks; flush();
        if (estimatedOnly) { row.status = "estimated_only_no_execution"; return { row, result: null }; }
        if (!Object.values(correlatedChecks).every(Boolean) || !barrierSource || !outerEventPlan) throw new Error("D5_correlation_gate_failed_no_execution");
      }
      const began = performance.now();
      try {
        const result = await c.query(sql, [...bindings]); row.elapsed_ms = performance.now()-began; row.status = "ok";
        return { row, result: result.rows[0] };
      } catch (error) {
        row.elapsed_ms = performance.now()-began; row.status = error instanceof pg.DatabaseError && error.code === "57014" ? "timeout" : "error";
        row.sqlstate = error instanceof pg.DatabaseError ? error.code : "client_error";
        if (row.status !== "timeout") throw error;
        return { row, result: null };
      }
    } finally { await c.query("rollback"); }
  }
  try {
    report.original_relations = await snapshot();
    for (const r of relations) await c.query(`alter table ${r} set (autovacuum_enabled=false)`);
    for (const distribution of ["uniform", "skew", "long_chain"] as const) {
      current = { scenario: distribution, arrivals: 100 };
      await configure({ seed: `pilot-${distribution}-100`, arrivals: 100, identities: distribution === "long_chain" ? 1 : 10, distribution, revisionEvery: 5, replayEvery: 7 });
    }
    await analyze("reference_after_three_100");
    const datasets = [];
    for (const distribution of ["uniform", "skew", "long_chain"] as const) {
      current = { scenario: distribution, arrivals: 500 };
      const f = await configure({ seed: `pilot-${distribution}-500`, arrivals: 500, identities: distribution === "long_chain" ? 1 : 10, distribution, revisionEvery: 5, replayEvery: 7 });
      if (distribution === "skew" || (lateralEnabled && distribution !== "long_chain")) continue;
      const doc = (await worker("select agrelli_journey.source_facts_v1($1::uuid,$2::uuid,$3::timestamptz) doc", [f.org,f.query.connection_id,f.query.as_of])).rows[0].doc;
      datasets.push({ distribution, f, doc, bindings: captureExperimentBindings(f.org,f.config,doc) });
    }
    for (const phase of ["old", "new"]) {
      if (phase === "new") await analyze("fresh_after_six_datasets");
      for (const d of datasets) {
        const pre = await snapshot(); expect(stampStats(pre)).toBe(frozen);
        const pair: Record<string, unknown> = { phase, dataset: d.distribution, before: pre, bindings_sha256: createHash("sha256").update(JSON.stringify(d.bindings)).digest("hex"), source_bytes: Buffer.byteLength(d.bindings[2]), source_events: d.doc.events.length, source_arrivals: d.doc.arrivals.length };
        comparisons.push(pair);
        if (lateralEnabled && phase === "old") {
          await c.query("begin isolation level repeatable read");
          try { await ownerContext(); pair.original_estimated_only = structuralPlan((await c.query(prepared.explainOriginal, [...d.bindings])).rows[0]["QUERY PLAN"]); }
          finally { await c.query("rollback"); }
        }
        for (const side of (lateralEnabled ? (phase === "old" ? ["variant"] as const : [] as const) : ["original", "variant"] as const)) {
          const x = await execution(q[side], d.bindings, `${phase}_${d.distribution}_${side}`);
          if (x.result) {
            const content = x.result.result; x.row.result_rows = content.length;
            x.row.result_digest = createHash("sha256").update(JSON.stringify(content)).digest("hex");
            x.row.result_serialized_bytes = Buffer.byteLength(JSON.stringify(content));
          }
          pair[side] = x.row; flush();
        }
        if (estimatedOnly) { pair.after = await snapshot(); expect(stampStats(pair.after as Awaited<ReturnType<typeof snapshot>>)).toBe(frozen); report.status = "estimated_only_complete_no_statement_execution"; flush(); return; }
        if (phase === "new") {
          const equality = await execution(q.equality, d.bindings, `equality_${d.distribution}`);
          pair.equality = { ...equality.row, result: equality.result };
          expect(equality.result?.equal_jsonb).toBe(true); expect(equality.result?.original_digest).toBe(equality.result?.variant_digest);
        } else pair.equality_status = "not SQL-proven in old condition; result digests comparable only on success";
        pair.after = await snapshot(); expect(stampStats(pair.after as Awaited<ReturnType<typeof snapshot>>)).toBe(frozen); flush();
      }
    }
    const d = datasets.at(-1)!; const event = d.doc.events[0];
    for (const kind of ["empty", "duplicate", "coverage_empty_available_null", ...(lateralEnabled ? ["missing_source", "missing_extraction"] as const : [])] as const) {
      const edgeEvent = kind === "missing_source" ? { ...event, source_record_id: randomUUID() } : kind === "missing_extraction" ? { ...event, extraction_run_id: randomUUID() } : event;
      const doc = { ...d.doc, events: kind === "empty" ? [] : kind === "duplicate" ? [event,event] : [edgeEvent] };
      const bindings = captureExperimentBindings(d.f.org,d.f.config,doc);
      const mutate = kind !== "coverage_empty_available_null" ? undefined : async () => {
        // Test fixture edge only; rolled back before returning to measured datasets.
        await c.query("update agrelli_source.extraction_runs set coverage='[]'::jsonb where id=$1", [event.extraction_run_id]);
        await c.query("update agrelli_identity.device_observations set availability='available',value=null where snapshot_id=$1 and field='device'", [event.snapshot_id]);
      };
      const edgeSql = q.equality.replace("original_rows,", "original_rows,(select count(*) from jsonb_array_elements(o.result) item where item->>'projection'='withheld') withheld_rows,(select count(*) from jsonb_array_elements(o.result) item where item->'coverage'='[]'::jsonb) empty_coverage_rows,");
      const x = await execution(edgeSql, bindings, `edge_${kind}`, mutate); edges.push({ ...x.row, result: x.result });
      expect(x.result?.equal_jsonb).toBe(true); expect(x.result?.original_digest).toBe(x.result?.variant_digest);
      if (kind === "empty" || kind === "missing_source" || kind === "missing_extraction") expect(x.result?.original_rows).toBe(0);
      if (kind === "duplicate") expect(x.result?.original_rows).toBe(14);
      if (kind === "coverage_empty_available_null") { expect(Number(x.result?.withheld_rows)).toBeGreaterThan(0); expect(Number(x.result?.empty_coverage_rows)).toBe(x.result?.original_rows); }
      flush();
    }
    report.status = "paired_comparisons_and_edges_completed";
  } finally {
    await c.end(); const after = hashes();
    report = { ...report, state: "finished", elapsed_ms: performance.now()-started, source_hashes_after: after, source_hashes_unchanged: JSON.stringify(before)===JSON.stringify(after), p95_or_250k_proven: false }; flush(); expect(after).toEqual(before);
  }
}, 480000);
