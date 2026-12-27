// @vitest-environment node
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { CAPTURE_MIGRATION, capturePlanCorrelation, CAPTURE_MIGRATION_SHA256, CAPTURE_OBSERVATIONS_ORIGINAL, CAPTURE_OBSERVATIONS_SHA256, captureExperimentBindings, captureExperimentSql } from "./agrelli-journey-capture-experiment";
const source = readFileSync(CAPTURE_MIGRATION, "utf8");
describe("D4 test-only capture SQL preparation", () => {
  it("fails closed if the anchored migration changes", () => {
    expect(() => captureExperimentSql(source + "\n")).toThrow("capture_experiment_source_drift");
  });
  it("prepares estimated plans without executing or enabling ANALYZE", () => {
    const q = captureExperimentSql(source);
    expect(q.explainOriginal).toMatch(/^explain \(format json, verbose true\)/);
    expect(q.explainVariant).not.toMatch(/\banalyze\b/i);
    expect(q.variant).toContain("event_metadata as materialized");
    expect(q.variant).not.toMatch(/\bdistinct\b|\bgroup by\b/i);
    for (const sql of [q.original, q.variant]) {
      expect(sql).toContain("order by snapshot_id,dimension,field,schema_path,ordinal");
      expect(sql).toContain("then 'withheld' else 'projected'");
      expect(sql).toContain("then 'restricted_value' else null");
      expect(sql).toContain('order by c::text collate "C"');
      expect(sql).toContain("null::text reference");
      expect(sql).not.toMatch(/\binto obs\b|\bp_org\b|\bcfg\b|\bsrc\b/);
    }
    expect(q.equality).toContain("is not distinct from");
  });
  it("anchors the extracted statement and reverses only the declared parameter/result substitutions", () => {
    expect(createHash("sha256").update(source).digest("hex")).toBe(CAPTURE_MIGRATION_SHA256);
    const start = source.indexOf(" select coalesce(jsonb_agg(to_jsonb(o)");
    const exact = source.slice(start, source.indexOf("\n select coalesce(jsonb_agg(to_jsonb(l)", start));
    expect(exact).toBe(CAPTURE_OBSERVATIONS_ORIGINAL);
    expect(createHash("sha256").update(exact).digest("hex")).toBe(CAPTURE_OBSERVATIONS_SHA256);
    const q = captureExperimentSql(source);
    const reversed = q.original.replaceAll("($1::uuid)", "p_org").replaceAll("($2::jsonb)", "cfg")
      .replaceAll("($3::jsonb)", "src").replace(" as result from (", " into obs from (") + ";";
    expect(reversed).toBe(exact.trim());
    const projection = (sql: string) => sql.slice(sql.indexOf("select coalesce(jsonb_agg(to_jsonb(o)"), sql.indexOf(" from ", sql.indexOf(") coverage")));
    expect(projection(q.variant).replace("m.api_format", "artifact.api_format").replace("m.coverage", "x.coverage"))
      .toBe(projection(q.original));
    expect(q.variant.slice(q.variant.lastIndexOf(" where (v.dimension"))).toBe(q.original.slice(q.original.lastIndexOf(" where (v.dimension")));
  });
  it("keeps three distinct per-ID lateral barriers without dropping duplicate rows", () => {
    const q = captureExperimentSql(source);
    expect(q.variantLateral.match(/join lateral/g)).toHaveLength(3);
    expect(q.variantLateral.match(/offset 0/g)).toHaveLength(3);
    expect(q.variantLateral).toContain("x0.id=(e->>'extraction_run_id')::uuid");
    expect(q.variantLateral).toContain("sr0.id=(e->>'source_record_id')::uuid");
    expect(q.variantLateral).toContain("a0.id=sr.payload_artifact_id");
    expect(q.variantLateral).not.toMatch(/\blimit\b|\bdistinct\b/i);
    const projection = (sql: string) => sql.slice(sql.indexOf("select coalesce(jsonb_agg(to_jsonb(o)"));
    expect(projection(q.variantLateral)).toBe(projection(q.variant));
  });
  it("binds documents as values and preserves duplicate source entries", () => {
    const input = { events: [{ snapshot_id: "synthetic" }, { snapshot_id: "synthetic" }] };
    const bindings = captureExperimentBindings("synthetic-org", { versions: { catalog: "test" } }, input);
    expect(JSON.parse(bindings[2])).toEqual(input);
    expect(captureExperimentSql(source).original).not.toContain("synthetic-org");
  });
});

// Saved plan contains no expressions. Attach explicit synthetic expressions to its
// real node/alias structure for recognizer tests; these are not recovered SQL.
describe("D5 correlation recognizer over saved sr0 plan structure", () => {
  const saved = JSON.parse(readFileSync("docs/agrelli/jornada-aquisicao/artifacts/t07/d5-2026-10-03T01-00-01-026Z-3678914.json", "utf8"));
  function fixture(negative?: "wrong_link" | "missing_id" | "missing_tenant") {
    const plan = structuredClone(saved.comparisons[0].candidate_estimated.estimated_plan);
    function decorate(value: unknown) {
      if (Array.isArray(value)) value.forEach(decorate);
      else if (value && typeof value === "object") {
        const n = value as Record<string, unknown>;
        if (n["Relation Name"] === "extraction_runs") { n["Index Cond"] = "organization_id = $1"; n.Filter = "id = ((e.value ->> 'extraction_run_id')::uuid)"; }
        if (n["Relation Name"] === "source_records") { n["Index Cond"] = "organization_id = $1"; n.Filter = "id = ((e.value ->> 'source_record_id')::uuid)"; }
        if (n["Relation Name"] === "payload_artifacts") n["Index Cond"] = `${negative === "missing_tenant" ? "" : "organization_id = $1 AND "}${negative === "missing_id" ? "id = $2" : `id = ${negative === "wrong_link" ? "unrelated" : "sr0"}.payload_artifact_id`}`;
        Object.values(n).forEach(decorate);
      }
    }
    decorate(plan); return plan;
  }
  it("accepts sr0 declared by the saved source_records node", () => {
    const result = capturePlanCorrelation(fixture());
    expect(result.sourceAliases).toContain("sr0");
    expect(Object.values(result.correlatedChecks)).toEqual([true,true,true]);
    expect(result.checks.extraction_runs).toBe(false);
  });
  it.each(["wrong_link", "missing_id", "missing_tenant"] as const)("rejects %s without weakening tenant/ID checks", negative => {
    expect(capturePlanCorrelation(fixture(negative)).correlatedChecks.payload_artifacts).toBe(false);
  });
});
