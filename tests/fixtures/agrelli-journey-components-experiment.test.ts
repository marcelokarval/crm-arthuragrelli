import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import {
  COMPONENTS_ALGORITHM, COMPONENTS_BLOCK_SIZE, COMPONENTS_CAPTURE_PATH, COMPONENTS_PROJECTION,
  COMPONENTS_SOURCE_PATH, COMPONENTS_ORACLE_SQL, COMPONENTS_ORACLE_ENVELOPE_SQL, COMPONENTS_SHARING_SQL,
  componentDigest, componentFrame, componentsRoot, componentsSourceSql, componentsExperimentSql,
  type ComponentMember,
} from "./agrelli-journey-components-experiment";

const source = readFileSync(COMPONENTS_SOURCE_PATH, "utf8"), capture = readFileSync(COMPONENTS_CAPTURE_PATH, "utf8");
const org = "10000000-0000-0000-0000-000000000001";
const hash = (bytes: Uint8Array) => createHash("sha256").update(bytes).digest("hex");
const member = (ordinal: number, value = '{"value": false}'): ComponentMember => ({
  kind: "observation", ordinal, digest: componentDigest(org, "observation", value),
});

it("frames UTF8 byte lengths, empty strings and embedded null without delimiter ambiguity", () => {
  expect(componentFrame("é").toString("hex")).toBe("00000002c3a9");
  expect(componentFrame("").toString("hex")).toBe("00000000");
  expect(componentFrame("a\0b").toString("hex")).toBe("00000003610062");
  expect(Buffer.concat([componentFrame("ab"), componentFrame("c")]))
    .not.toEqual(Buffer.concat([componentFrame("a"), componentFrame("bc")]));
  expect(() => componentFrame(null as unknown as string)).toThrow("c1_invalid_frame");
});

it("matches an independently constructed byte frame; never JSON.stringify as JSONB oracle", () => {
  const fields = ["C1/component", COMPONENTS_PROJECTION, org, "observation", '{"value": 0}'];
  const chunks = fields.flatMap(text => {
    const bytes = new TextEncoder().encode(text), length = new Uint8Array(4);
    new DataView(length.buffer).setInt32(0, bytes.length, false);
    return [length, bytes];
  });
  expect(componentDigest(org, "observation", fields[4]!)).toBe(hash(Buffer.concat(chunks)));
  expect(() => componentDigest(org.toUpperCase().replace("10000000", "ABCDEF00"), "event", "{}"))
    .toThrow("c1_canonical_uuid_required");
});

it("binds tenant, kind, payload values and freezes null/false/zero distinctions", () => {
  const digests = ["null", "false", "0", '"0"', '""'].map(value => componentDigest(org, "observation", `{"value": ${value}}`));
  expect(new Set(digests).size).toBe(5);
  expect(componentDigest(org, "event", "{}"))
    .not.toBe(componentDigest(org.replace(/1$/, "2"), "event", "{}"));
  expect(componentDigest(org, "event", "{}")).not.toBe(componentDigest(org, "arrival", "{}"));
  expect(componentDigest(org, "event", '{"occurred_at": "2026-01-01T00:00:00.000001Z"}'))
    .not.toBe(componentDigest(org, "event", '{"occurred_at": "2026-01-01T00:00:00.000002Z"}'));
});

it("root binds multiplicity, member order and block boundaries; random physical IDs are absent", () => {
  const one = [member(1)], two = [...one, member(2)];
  expect(componentsRoot(one)).not.toBe(componentsRoot(two));
  const values = [member(1, "{}"), member(2, '{"a": 1}')];
  expect(componentsRoot(values)).not.toBe(componentsRoot([
    { ...values[1]!, ordinal: 1 }, { ...values[0]!, ordinal: 2 },
  ]));
  const boundary = Array.from({ length: COMPONENTS_BLOCK_SIZE }, (_, i) => member(i + 1));
  expect(componentsRoot(boundary)).not.toBe(componentsRoot([...boundary, member(COMPONENTS_BLOCK_SIZE + 1)]));
  expect(componentsRoot(boundary)).toBe(componentsRoot(boundary.map(m => ({ ...m }))));
  const empty = hash(Buffer.concat(["C1/root", COMPONENTS_ALGORITHM, "512", "0"].map(componentFrame)));
  expect(componentsRoot([])).toBe(empty);
});

it("rejects ordinal gaps, duplicates, bad digests, unsafe integers and kind reordering", () => {
  for (const rows of [[member(2)], [member(1), member(1)], [member(Number.MAX_SAFE_INTEGER + 1)],
    [{ ...member(1), digest: "0" }], [{ ...member(1), kind: "event" as const }, { ...member(1), kind: "arrival" as const }]])
    expect(() => componentsRoot(rows)).toThrow("c1_invalid_members");
});

it("freezes exact source bodies and keeps live projections relational", () => {
  const relational = componentsSourceSql(source, capture);
  expect(relational).toContain("from agrelli_analytics.journey_event_revisions_v1");
  expect(relational).toContain("union all select 'arrival'::text,to_jsonb(f) from facts f");
  expect(relational).toContain("not v.revoked");
  expect(relational).not.toContain("jsonb_agg");
  expect(relational).not.toContain("source_facts_v1(");
  expect(() => componentsSourceSql(source + "\n", capture)).toThrow("c1_source_drift");
  expect(() => componentsSourceSql(source, capture + "\n")).toThrow("c1_source_drift");
});

it("generated experiment retains complete checks and excludes V1 reconstruction from capture", () => {
  const sql = componentsExperimentSql(source, capture);
  expect(sql).toContain("snapshot_required");
  expect(sql).toContain("foreign key(organization_id,kind,component_digest)");
  expect(sql).toContain("perform count(*) from c1_components_harness.read_rows(p_org,f.id,f.digest)");
  expect(sql).toContain("c.digest is distinct from c1_components_harness.component_digest");
  expect(sql).toContain("root_digest(p_org,p_id)");
  expect(sql).not.toContain("security definer");
  expect(sql).not.toContain("grant execute");
  expect(sql).not.toContain("read_retained_inputs_v1");
  expect(sql).not.toContain("source_document");
  expect(sql).not.toContain("source_facts_v1(");
});

it("oracle is explicitly separate, bidirectional and multiplicity/order sensitive", () => {
  expect(COMPONENTS_ORACLE_SQL.match(/except all/g)).toHaveLength(4);
  expect(COMPONENTS_ORACLE_SQL).toContain("ordered_missing");
  expect(COMPONENTS_ORACLE_SQL).toContain("(doc->'source_document')-'events'-'arrivals'");
  expect(COMPONENTS_ORACLE_SQL).not.toContain("select distinct");
  expect(COMPONENTS_ORACLE_ENVELOPE_SQL).toContain("'source_document'");
  expect(COMPONENTS_ORACLE_ENVELOPE_SQL).toContain("read_rows");
});

it("C2 sharing separates bag intersection from physical row reuse and exposes orphans", () => {
  expect(COMPONENTS_SHARING_SQL).toContain("shared_members as (select * from a intersect all select * from b)");
  expect(COMPONENTS_SHARING_SQL).toContain("shared_components as (select * from a intersect select * from b)");
  expect(COMPONENTS_SHARING_SQL).toContain("physical_rows");
  expect(COMPONENTS_SHARING_SQL).toContain("unreferenced_components");
  expect(COMPONENTS_SHARING_SQL).not.toMatch(/\b(insert|update|delete)\b/i);
});
