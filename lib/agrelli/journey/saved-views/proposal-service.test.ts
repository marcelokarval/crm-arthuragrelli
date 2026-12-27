// @vitest-environment node
import { describe, expect, it, vi } from "vitest";
import { createGoldenFixture } from "../analytics/golden-fixture";
import { JOURNEY_RETAINED_VERSIONS } from "../analytics/configuration-contract";
import { ANALYTICS_INVESTIGATOR_CATALOG } from "../analytics/investigator-contract";
import { analyticsPageKey } from "../analytics/contract";
import { formatUtcMicroseconds, parseUtcMicroseconds } from "../analytics/time";
import { awaitAnalyticsOperation } from "../analytics/operation-wait";
import { createSavedViewAuthority } from "./authority";
import { SAVED_VIEW_CONTRACT_VERSION } from "./contract";
import { proposeSavedView, type SavedViewProposalDependencies } from "./proposal-service";
vi.mock("@/lib/auth/require-role", () => ({ requireRole: vi.fn() }));
vi.mock("@/lib/supabase/server", () => ({ createClient: vi.fn() }));
const id = "30000000-0000-4000-8000-000000000001";
const actor = "30000000-0000-4000-8000-000000000002";
const other = "30000000-0000-4000-8000-000000000003";
async function fixture() {
  const controller = new AbortController();
  const result = structuredClone(createGoldenFixture().result);
  const run = result.run;
  run.versions = { ...JOURNEY_RETAINED_VERSIONS, retention: "fixture.v1" };
  let now = run.created_at;
  const definition = { contract_version: SAVED_VIEW_CONTRACT_VERSION, kind: "saved_view" as const, name: "Sintética", query: run.query };
  const view = { id, organization_id: run.organization_id, owner_user_id: actor, revision: 2, definition };
  const config = {
    organization_id: run.organization_id, connection_id: run.query.connection_id,
    funnel_version_id: run.query.funnel_version_id, configuration_version: "fixture.v1",
    analytic_origin: run.inputs.anchor_replay.partition_origin, policy: run.query.policy,
    entry_pages: run.query.entry_pages, target_pages: run.query.target_pages, known_history_gaps: [],
    retention: { version: "fixture.v1", run_ttl_ms: 10000, cursor_ttl_ms: 1000 }, versions: run.versions,
    labels: [...run.query.entry_pages, ...run.query.target_pages].map(page => ({ page: analyticsPageKey(page), label: "Sintético" })),
    investigator_catalog: ANALYTICS_INVESTIGATOR_CATALOG,
  };
  const issuance = { organization_id: run.organization_id, actor_id: actor, context_run_id: id, turn_id: other, expires_at: "2099-01-01T00:00:00Z" };
  const role = vi.fn().mockImplementation(async () => ({ ok: true as const, user: { id: actor }, org: { orgId: run.organization_id } }));
  const issuer = { readCurrent: vi.fn().mockResolvedValue(issuance), readIssued: vi.fn().mockImplementation(async () => issuance) };
  const claims = { sub: actor, session_id: id };
  const authority = createSavedViewAuthority({
    role, issuer, signal: controller.signal, wait: awaitAnalyticsOperation, now: () => now,
    client: async () => ({ auth: {
      getUser: async () => ({ data: { user: { id: actor } }, error: null }),
      getClaims: async () => ({ data: { claims }, error: null }),
    } }),
  });
  const invocation = await authority.issueInvocation();
  const dispatch = vi.fn<SavedViewProposalDependencies["analytics"]["dispatch"]>().mockImplementation(async (_input, deps) => {
    await deps.authorize();
    return { ok: true, value: structuredClone(result) };
  });
  const deps: SavedViewProposalDependencies = {
    authority, signal: controller.signal, now: () => now,
    readView: vi.fn(async () => structuredClone(view)),
    readVersion: vi.fn(async () => ({ ...structuredClone(view), revision: 1 })),
    readConfiguration: vi.fn(async () => structuredClone(config)),
    analytics: { dispatch, authorize: async () => ({ organization_id: run.organization_id }), connect: async () => { throw new Error("no DB"); } },
  };
  const input = { operation: "update", object_id: id, base_revision: 2, definition };
  return { input, invocation, deps, view, result, config, dispatch, controller, issuance, claims, role, setNow: (value: string) => { now = value; } };
}
describe("server-only saved-view proposals", () => {
  it("executes real T10 and reads back the same run without operation issuance", async () => {
    const f = await fixture();
    const reply = await proposeSavedView(f.input, f.invocation, f.deps);
    expect(reply).toMatchObject({ ok: true, value: { state: "validated_proposal", application: "unavailable", promotion: "unavailable", grant: "not_evaluated", candidate: { preview: { context_run_id: id, turn_id: other, run_id: f.result.run.run_id } } } });
    expect(f.dispatch.mock.calls.map(([op]) => op.operation)).toEqual(["execute", "read_run"]);
    expect(f.dispatch.mock.calls.every(([, deps]) => deps.signal === f.controller.signal)).toBe(true);
    expect(JSON.stringify(reply)).not.toContain("operation_id");
  });
  it("reverts from trusted immutable history", async () => {
    const f = await fixture();
    expect(await proposeSavedView({ operation: "revert", object_id: id, base_revision: 2, restore_revision: 1 }, f.invocation, f.deps)).toMatchObject({ ok: true, value: { candidate: { operation: "revert", restore_revision: 1, definition: f.view.definition } } });
  });
  it("rejects a JSON clone of the invocation", async () => {
    const f = await fixture();
    expect(await proposeSavedView(f.input, structuredClone(f.invocation), f.deps)).toEqual({ ok: false, code: "forbidden" });
    expect(f.dispatch).not.toHaveBeenCalled();
  });
  it.each(["owner", "revision", "history"])("rejects wrong %s", async field => {
    const f = await fixture();
    if (field === "owner") f.view.owner_user_id = other;
    if (field === "revision") f.view.revision = 3;
    if (field === "history") f.deps.readVersion = async () => ({ ...f.view, revision: 2 });
    const input = field === "history" ? { operation: "revert", object_id: id, base_revision: 2, restore_revision: 1 } : f.input;
    expect(await proposeSavedView(input, f.invocation, f.deps)).toMatchObject({ ok: false });
    expect(f.dispatch).not.toHaveBeenCalled();
  });
  it.each(["session", "turn", "support", "revision"])("rejects concurrent %s change", async field => {
    const f = await fixture();
    f.dispatch.mockImplementation(async () => {
      if (field === "session") f.claims.session_id = other;
      if (field === "turn") f.issuance.turn_id = id;
      if (field === "support") f.role.mockResolvedValue({ ok: true, user: { id: actor, support: { mode: "full" } }, org: { orgId: f.view.organization_id } });
      if (field === "revision") f.view.revision++;
      return { ok: true, value: structuredClone(f.result) };
    });
    expect(await proposeSavedView(f.input, f.invocation, f.deps)).toMatchObject({ ok: false });
  });
  it.each(["run", "digest", "query"])("rejects tampered readback %s", async field => {
    const f = await fixture();
    f.dispatch.mockImplementation(async op => {
      const value = structuredClone(f.result);
      if (op.operation === "read_run") {
        if (field === "run") value.run.run_id = other;
        if (field === "digest") value.run.result_digest = "b".repeat(64);
        if (field === "query") value.run.query.as_of = "2026-01-01T00:00:00.000001Z";
      }
      return { ok: true, value };
    });
    expect(await proposeSavedView(f.input, f.invocation, f.deps)).toMatchObject({ ok: false });
  });
  it.each(["organization", "version", "microsecond"])("rejects preview %s mismatch", async field => {
    const f = await fixture();
    f.dispatch.mockImplementation(async () => {
      const value = structuredClone(f.result);
      if (field === "organization") value.run.organization_id = other;
      if (field === "version") value.run.versions.engine = "unknown.v1";
      if (field === "microsecond") value.run.query.as_of = formatUtcMicroseconds(parseUtcMicroseconds(value.run.query.as_of) + 1n);
      return { ok: true, value };
    });
    expect(await proposeSavedView(f.input, f.invocation, f.deps)).toMatchObject({ ok: false });
  });
  it("keeps a preview live one microsecond before its TTL", async () => {
    const f = await fixture();
    const expiry = [f.result.run.expires_at, f.result.run.inputs.facts_expires_at].map(parseUtcMicroseconds).reduce((a, b) => a < b ? a : b);
    f.setNow(formatUtcMicroseconds(expiry - 1n));
    expect(await proposeSavedView(f.input, f.invocation, f.deps)).toMatchObject({ ok: true });
  });
  it.each(["unavailable", "run_expired", "forbidden"] as const)("preserves safe analytics error %s on execute/readback", async code => {
    for (const operation of ["execute", "read_run"]) {
      const f = await fixture();
      f.dispatch.mockImplementation(async op => op.operation === operation ? { ok: false, code } : { ok: true, value: structuredClone(f.result) });
      expect(await proposeSavedView(f.input, f.invocation, f.deps)).toEqual({ ok: false, code });
    }
  });
  it("snapshots issuance rather than trusting a mutable seam reference", async () => {
    const f = await fixture();
    const mutable = { ...f.invocation };
    f.deps.authority = { revalidate: async () => mutable };
    f.deps.readView = async () => { mutable.actor_id = other; return structuredClone(f.view); };
    expect(await proposeSavedView(f.input, f.invocation, f.deps)).toEqual({ ok: false, code: "forbidden" });
  });
  it("preserves run_expired without inventing a new query", async () => {
    const f = await fixture();
    f.dispatch.mockResolvedValue({ ok: false, code: "run_expired" });
    expect(await proposeSavedView(f.input, f.invocation, f.deps)).toEqual({ ok: false, code: "run_expired" });
  });
  it("rejects preview TTL equality", async () => {
    const f = await fixture();
    f.setNow(f.result.run.expires_at);
    expect(await proposeSavedView(f.input, f.invocation, f.deps)).toEqual({ ok: false, code: "preview_expired" });
  });
  it.each(["before", "during"])("aborts %s IO", async phase => {
    const f = await fixture();
    if (phase === "before") f.controller.abort();
    else f.deps.readView = async () => { f.controller.abort(); return new Promise(() => {}); };
    expect(await proposeSavedView(f.input, f.invocation, f.deps)).toEqual({ ok: false, code: "unavailable" });
    expect(f.dispatch).not.toHaveBeenCalled();
  });
});
