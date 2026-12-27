/** Test-only fixed SQL. Never import into production or execute during module loading. */
import { createHash } from "node:crypto";
export const CAPTURE_MIGRATION = "supabase/migrations/20261002210000_0247_agrelli_journey_retained_runs.sql";
export const CAPTURE_MIGRATION_SHA256 = "ddc4c61a29ca08966f8693028dfdd10f87bbbfd9d3bb6cdacdd01c8388b968bb";
export const CAPTURE_OBSERVATIONS_SHA256 = "86ed8b797798118960008b2c2f3842bcf3fa12f9e48338fbb6db301a0dcc11a4";
export const CAPTURE_OBSERVATIONS_ORIGINAL = " select coalesce(jsonb_agg(to_jsonb(o) order by snapshot_id,dimension,field,schema_path,ordinal),'[]'::jsonb) into obs from (\n select v.organization_id,v.snapshot_id,cfg->'versions'->>'catalog' catalog_version,v.dimension,v.field,v.availability,v.value,\n null::text reference,null::text reference_namespace,null::text identifier_key_version,\n v.ordinal,v.schema_path,v.unit,v.scope,v.window_seconds,v.trust,v.applicability,artifact.api_format source_format,\n case when v.availability='available' and v.value is null then 'withheld' else 'projected' end projection,\n case when v.availability='available' and v.value is null then 'restricted_value' else null end projection_reason,\n coalesce((select jsonb_agg(jsonb_build_object('schema_path',v.schema_path,'disposition',c->>'disposition','reason',c->>'reason') order by c::text collate \"C\") from jsonb_array_elements(x.coverage) c where c->>'path'=v.source_path),'[]'::jsonb) coverage\n from jsonb_array_elements(src->'events') e\n join agrelli_analytics.observations_360 v on v.organization_id=p_org and v.snapshot_id=(e->>'snapshot_id')::uuid\n join agrelli_source.extraction_runs x on x.organization_id=p_org and x.id=(e->>'extraction_run_id')::uuid\n join agrelli_source.source_records sr on sr.organization_id=p_org and sr.id=(e->>'source_record_id')::uuid\n join agrelli_source.payload_artifacts artifact on artifact.organization_id=p_org and artifact.id=sr.payload_artifact_id\n where (v.dimension,v.field) in (('device','device'),('device','os'),('signal','bot'),('signal','vpn'),('identity','confidence.score'))\n ) o;";
const hash = (text: string) => createHash("sha256").update(text).digest("hex");
const originalJoins = ` from jsonb_array_elements(src->'events') e
 join agrelli_analytics.observations_360 v on v.organization_id=p_org and v.snapshot_id=(e->>'snapshot_id')::uuid
 join agrelli_source.extraction_runs x on x.organization_id=p_org and x.id=(e->>'extraction_run_id')::uuid
 join agrelli_source.source_records sr on sr.organization_id=p_org and sr.id=(e->>'source_record_id')::uuid
 join agrelli_source.payload_artifacts artifact on artifact.organization_id=p_org and artifact.id=sr.payload_artifact_id`;
const metadata = `with event_metadata as materialized (
 select (e->>'snapshot_id')::uuid snapshot_id,x.coverage,artifact.api_format
 from jsonb_array_elements(src->'events') e
 join agrelli_source.extraction_runs x on x.organization_id=p_org and x.id=(e->>'extraction_run_id')::uuid
 join agrelli_source.source_records sr on sr.organization_id=p_org and sr.id=(e->>'source_record_id')::uuid
 join agrelli_source.payload_artifacts artifact on artifact.organization_id=p_org and artifact.id=sr.payload_artifact_id
)
`;
const metadataLateral = `with event_metadata as materialized (
 select (e->>'snapshot_id')::uuid snapshot_id,x.coverage,artifact.api_format
 from jsonb_array_elements(src->'events') e
 join lateral (select coverage from agrelli_source.extraction_runs x0
   where x0.organization_id=p_org and x0.id=(e->>'extraction_run_id')::uuid offset 0) x on true
 join lateral (select payload_artifact_id from agrelli_source.source_records sr0
   where sr0.organization_id=p_org and sr0.id=(e->>'source_record_id')::uuid offset 0) sr on true
 join lateral (select api_format from agrelli_source.payload_artifacts a0
   where a0.organization_id=p_org and a0.id=sr.payload_artifact_id offset 0) artifact on true
)
`;
/** Bindings: organization UUID, frozen configuration JSON, frozen source_document JSON.
 * Source/configuration are captured once; no repeated source RPC or clock watermark. */
export type CaptureExperimentBindings = readonly [string, string, string];
export function captureExperimentBindings(organization: string, configuration: unknown, source: unknown): CaptureExperimentBindings {
  return [organization, JSON.stringify(configuration), JSON.stringify(source)];
}
function bind(sql: string) {
  return sql.replace(" into obs from (", " as result from (")
    .replace(/\bp_org\b/g, "($1::uuid)").replace(/\bcfg\b/g, "($2::jsonb)").replace(/\bsrc\b/g, "($3::jsonb)").trim().replace(/;$/, "");
}
export function captureExperimentSql(migrationSource: string) {
  if (hash(migrationSource) !== CAPTURE_MIGRATION_SHA256 || !migrationSource.includes(CAPTURE_OBSERVATIONS_ORIGINAL)
    || hash(CAPTURE_OBSERVATIONS_ORIGINAL) !== CAPTURE_OBSERVATIONS_SHA256
    || !CAPTURE_OBSERVATIONS_ORIGINAL.includes(originalJoins)) throw new Error("capture_experiment_source_drift");
  const original = bind(CAPTURE_OBSERVATIONS_ORIGINAL);
  const variant = bind(metadata + CAPTURE_OBSERVATIONS_ORIGINAL.replace(originalJoins,
    ` from event_metadata m
 join agrelli_analytics.observations_360 v on v.organization_id=p_org and v.snapshot_id=m.snapshot_id`)
    .replace("artifact.api_format source_format", "m.api_format source_format").replace("jsonb_array_elements(x.coverage)", "jsonb_array_elements(m.coverage)"));
  const variantLateral = variant.replace(bind(metadata), bind(metadataLateral));
  const equalityFor = (candidate: string) => `with original_result as materialized (${original}), variant_result as materialized (${candidate})
select o.result is not distinct from v.result as equal_jsonb,
encode(extensions.digest(convert_to(o.result::text,'UTF8'),'sha256'),'hex') original_digest,
encode(extensions.digest(convert_to(v.result::text,'UTF8'),'sha256'),'hex') variant_digest,
jsonb_array_length(o.result) original_rows,jsonb_array_length(v.result) variant_rows
from original_result o cross join variant_result v`;
  return { original, variant, variantLateral, equalityLateral: equalityFor(variantLateral),
    explainOriginal: `explain (format json, verbose true) ${original}`,
    explainVariant: `explain (format json, verbose true) ${variant}`,
    equality: `with original_result as materialized (${original}), variant_result as materialized (${variant})
select o.result is not distinct from v.result as equal_jsonb,
encode(extensions.digest(convert_to(o.result::text,'UTF8'),'sha256'),'hex') original_digest,
encode(extensions.digest(convert_to(v.result::text,'UTF8'),'sha256'),'hex') variant_digest,
jsonb_array_length(o.result) original_rows,jsonb_array_length(v.result) variant_rows
from original_result o cross join variant_result v`,
  };
}

/** Examines raw EXPLAIN only in memory; returns identifiers/booleans, never expressions. */
export function capturePlanCorrelation(rawPlan: unknown) {
  const all: Record<string, unknown>[] = [];
  function visit(value: unknown) {
    if (Array.isArray(value)) value.forEach(visit);
    else if (value && typeof value === "object") { const n = value as Record<string, unknown>; if (n["Node Type"]) all.push(n); Object.values(n).forEach(visit); }
  }
  visit(rawPlan);
  const sourceAliases = all.filter(n => n["Relation Name"] === "source_records").map(n => String(n.Alias)).filter(a => /^[A-Za-z_][A-Za-z0-9_]*$/.test(a));
  const eventAliases = all.filter(n => n["Node Type"] === "Function Scan" && n.Alias === "e").map(n => String(n.Alias));
  const checks: Record<string, boolean> = {}, correlatedChecks: Record<string, boolean> = {};
  const nodeChecks: Record<string, unknown>[] = [];
  for (const [relation, reference] of [["extraction_runs", "extraction_run_id"], ["source_records", "source_record_id"], ["payload_artifacts", "payload_artifact_id"]] as const) {
    const nodes = all.filter(n => n["Relation Name"] === relation);
    const results = nodes.map(n => {
      const expressions = ["Index Cond", "Filter", "Recheck Cond"].map(k => String(n[k] ?? "")).join(" ");
      const aliases = relation === "payload_artifacts" ? sourceAliases : eventAliases;
      const field = relation === "payload_artifacts" ? "payload_artifact_id" : "value";
      const outer = aliases.some(alias => new RegExp(`\\b${alias}\\.${field}\\b`).test(expressions));
      const id = expressions.includes(reference), tenant = expressions.includes("organization_id");
      nodeChecks.push({ relation, scan_type: n["Node Type"], index_name: n["Index Name"], alias: n.Alias,
        outer_reference: outer, id_reference: id, tenant_reference: tenant,
        clauses: Object.fromEntries(["Index Cond", "Filter", "Recheck Cond"].map(key => [key, { id_reference: String(n[key] ?? "").includes(reference), organization_reference: String(n[key] ?? "").includes("organization_id") }])) });
      return id && tenant && outer;
    });
    checks[relation] = nodes.some(n => /Index.*Scan/.test(String(n["Node Type"])) && String(n["Index Cond"]).includes(reference) && (String(n["Filter"])+String(n["Index Cond"])).includes("organization_id"));
    correlatedChecks[relation] = results.some(Boolean);
  }
  return { checks, correlatedChecks, nodeChecks, sourceAliases, outerEventPlan: eventAliases.length > 0 };
}
