// @vitest-environment node
import { expect, it, vi } from "vitest";
import { randomUUID } from "node:crypto";
import {
  runJourneyBrowserFixture,
  JourneyFixtureFailure,
  type JourneyFixtureSavedViewLimits,
  type JourneyFixtureDependencies,
  type JourneyFixtureEnvironment,
} from "./agrelli-journey-browser-fixture";
import { journeyConfigurationSchema } from "../lib/agrelli/journey/analytics/configuration-contract";
const fixtureId = "10000000-0000-4000-8000-000000000001";
const parameters = {
  window_ms: 60000 as const,
  run_ttl_ms: 3600000 as const,
  cursor_ttl_ms: 60000 as const,
};
const password = "synthetic-only-test-password";
const now = () => new Date("2026-10-02T15:00:00.000Z");
function setup() {
  const calls: { sql: string; values?: unknown[] }[] = [];
  const environment: JourneyFixtureEnvironment = {
    approved_target: {
      kind: "exclusive_pg_harness",
      harness_id: "unit-only-harness",
      evidence_id: "official-harness-invocation",
      channels: "auth_stub_rest_sql_no_live_app",
    },
    environment_id: "trusted-local-target",
    app_origin: "http://localhost:3020",
    auth_origin: "http://127.0.0.1:54321",
    database: { host: "127.0.0.1", port: 54322, name: "postgres" },
  };
  const deps: JourneyFixtureDependencies = {
    database: {
      connectionParameters: { host: "127.0.0.1", port: 54322, database: "postgres" },
      query: vi.fn(async (sql, values) => {
        calls.push({ sql, values });
        if (sql.includes("agrelli_fingerprint_capture_360_v1"))
          return { rows: [{ result: { artifact_id: randomUUID(), receipt_id: randomUUID() } }] };
        return { rows: [] };
      }),
    },
    authorizeApply: vi.fn(async () => environment),
    authAdmin: { createUser: vi.fn(async () => ({ id: randomUUID() })) },
    provisioning: {
      createOrganization: vi.fn(async (input) => ({ id: input.id })),
      createMembership: vi.fn(async () => undefined),
      createConnection: vi.fn(async () => ({ id: randomUUID() })),
      createCatalog: vi.fn(async () => undefined),
      createConfiguration: vi.fn(async () => undefined),
      verifyProvisioned: vi.fn(async () => true),
    },
  };
  return { deps, calls, environment };
}
const opts = {
  requested_target_kind: "exclusive_pg_harness" as const,
  fixtureId,
  parameters,
  password,
  now,
  argv: ["--apply"],
};
it("dry-run and nonliteral apply never invoke authorization, provisioning or SQL", async () => {
  for (const argv of [undefined, [], ["--apply=false"]]) {
    const { deps, calls } = setup();
    const result = await runJourneyBrowserFixture({ ...opts, argv }, deps);
    expect(result).toMatchObject({
      mode: "dry_run",
      retention: "explicit_T13_authorization_required",
      planned_counts: { identities: 2, entries: 2, destinations: 1, events: 2 },
    });
    expect(deps.authorizeApply).not.toHaveBeenCalled();
    expect(deps.authAdmin.createUser).not.toHaveBeenCalled();
    expect(calls).toEqual([]);
    expect(JSON.stringify(result)).not.toContain(password);
  }
});
it("rejects parameters, invalid time and missing credentials before any adapters", async () => {
  for (const options of [
    { ...opts, parameters: { ...parameters, window_ms: 86400000 } },
    { ...opts, password: "short" },
    { ...opts, now: () => new Date("invalid") },
    { ...opts, parameters: { ...parameters, default_product: true } },
  ]) {
    const { deps } = setup();
    await expect(runJourneyBrowserFixture(options as never, deps)).rejects.toThrow(
      "journey_fixture_invalid_options",
    );
    expect(deps.authorizeApply).not.toHaveBeenCalled();
    expect(deps.provisioning.createOrganization).not.toHaveBeenCalled();
  }
});
it("requires trusted isolation and matching actual host/port/database plus local origins", async () => {
  for (const mutate of [
    (e: JourneyFixtureEnvironment) => {
      e.approved_target = undefined as never;
    },
    (e: JourneyFixtureEnvironment) => {
      e.app_origin = "https://remote.example.invalid";
    },
    (e: JourneyFixtureEnvironment) => {
      e.auth_origin = "http://user:secret@localhost:54321";
    },
    (e: JourneyFixtureEnvironment) => {
      e.database.port = 1;
    },
    (e: JourneyFixtureEnvironment) => {
      e.database.name = "different";
    },
    (e: JourneyFixtureEnvironment) => {
      e.database.host = "remote";
    },
    (e: JourneyFixtureEnvironment) => {
      e.environment_id = "";
    },
  ]) {
    const { deps, environment, calls } = setup();
    mutate(environment);
    await expect(runJourneyBrowserFixture(opts, deps)).rejects.toThrow(
      "journey_fixture_environment_forbidden",
    );
    expect(deps.provisioning.createOrganization).not.toHaveBeenCalled();
    expect(calls).toEqual([]);
  }
  const { deps } = setup();
  vi.mocked(deps.authorizeApply).mockResolvedValue(null);
  await expect(runJourneyBrowserFixture(opts, deps)).rejects.toThrow(
    "journey_fixture_environment_forbidden",
  );
});
it("builds valid catalog/config and publishes two identities and contractual bound page sources without refresh", async () => {
  const { deps, calls } = setup();
  const result = await runJourneyBrowserFixture(opts, deps);
  expect(result.mode).toBe("applied");
  const config = vi.mocked(deps.provisioning.createConfiguration).mock.calls[0]![0];
  expect(journeyConfigurationSchema.parse(config)).toEqual(config);
  expect(config.policy.window_ms).toBe(60000);
  expect(config.retention.run_ttl_ms).toBe(3600000);
  expect(config.retention.cursor_ttl_ms).toBe(60000);
  expect(config.known_history_gaps).toEqual([]);
  const catalog = vi.mocked(deps.provisioning.createCatalog).mock.calls[0]![0];
  expect(catalog.pages.map((p) => p.page)).toEqual([...config.entry_pages, ...config.target_pages]);
  expect(vi.mocked(deps.provisioning.createMembership).mock.calls[0]![0]).toMatchObject({
    role: "agent",
    organization_id: result.organization_id,
    user_id: result.user_id,
  });
  expect(deps.provisioning.verifyProvisioned).toHaveBeenCalledTimes(1);
  const published = calls.filter((c) => c.sql.includes("publish_source_v1"));
  expect(published).toHaveLength(2);
  const payloads = published.map((c) => JSON.parse(c.values![2] as string));
  expect(new Set(payloads.map((p) => p.event.visitor_reference)).size).toBe(2);
  const sources = published.flatMap((c) => JSON.parse(c.values![3] as string));
  expect(sources).toHaveLength(3);
  expect(sources.every((s) => s.binding_id === catalog.binding_id)).toBe(true);
  expect(sources.map((s) => s.route_reference)).toEqual([
    catalog.pages[0]!.route_reference,
    catalog.pages[1]!.route_reference,
    catalog.pages[0]!.route_reference,
  ]);
  expect(calls.some((c) => /refresh|delete|truncate|disable trigger/i.test(c.sql))).toBe(false);
  expect(JSON.stringify(result)).not.toMatch(
    /password|ciphertext|email|encryptionKey|identifierKey/,
  );
});
it("records only owned nonsecret partial state and never retries or deletes after readback failure", async () => {
  const { deps, calls } = setup();
  vi.mocked(deps.provisioning.verifyProvisioned).mockResolvedValue(false);
  let error: unknown;
  try {
    await runJourneyBrowserFixture(opts, deps);
  } catch (e) {
    error = e;
  }
  expect(error).toBeInstanceOf(JourneyFixtureFailure);
  const failure = error as JourneyFixtureFailure;
  expect(failure.stage).toBe("readback");
  expect(failure.receipt.mode).toBe("partial");
  expect(failure.receipt.user_id).toBeTruthy();
  expect(failure.receipt.attempted).not.toContain("event_0");
  expect(calls).toEqual([]);
  expect(deps.provisioning.createOrganization).toHaveBeenCalledTimes(1);
  expect(JSON.stringify(error)).not.toContain(password);
});
it("sanitizes provider errors while retaining identifiers for partial lookup", async () => {
  const { deps } = setup();
  vi.mocked(deps.authAdmin.createUser).mockRejectedValue(
    new Error("secret-provider-private-details"),
  );
  let error: unknown;
  try {
    await runJourneyBrowserFixture(opts, deps);
  } catch (e) {
    error = e;
  }
  expect(error).toBeInstanceOf(JourneyFixtureFailure);
  expect((error as JourneyFixtureFailure).message).toBe("journey_fixture_apply_failed");
  expect((error as JourneyFixtureFailure).receipt.attempted).toEqual(["organization", "user"]);
  expect(JSON.stringify(error)).not.toContain("secret-provider");
  expect(deps.provisioning.createMembership).not.toHaveBeenCalled();
});

it("missing trusted provisioning adapter is refused before any writes", async () => {
  const { deps, calls } = setup();
  deps.provisioning.verifyProvisioned = undefined as never;
  await expect(runJourneyBrowserFixture(opts, deps)).rejects.toThrow(
    "journey_fixture_adapters_required",
  );
  expect(deps.provisioning.createOrganization).not.toHaveBeenCalled();
  expect(deps.authAdmin.createUser).not.toHaveBeenCalled();
  expect(calls).toEqual([]);
});
it("publication failure returns partial receipt with no second event or implicit retry", async () => {
  const { deps, calls } = setup();
  const original = deps.database.query;
  deps.database.query = async (sql, values) => {
    if (sql.includes("publish_source_v1")) throw new Error("private-provider-details");
    return original(sql, values);
  };
  let error: unknown;
  try {
    await runJourneyBrowserFixture(opts, deps);
  } catch (e) {
    error = e;
  }
  expect(error).toBeInstanceOf(JourneyFixtureFailure);
  const failure = error as JourneyFixtureFailure;
  expect(failure.stage).toBe("event_0");
  expect(failure.receipt.mode).toBe("partial");
  expect(failure.receipt.attempted).not.toContain("event_1");
  expect(calls.filter((c) => c.sql.includes("agrelli_fingerprint_capture_360_v1"))).toHaveLength(1);
  expect(calls.some((c) => c.sql === "rollback")).toBe(true);
  expect(JSON.stringify(failure)).not.toContain("private-provider");
});

const savedViewLimits: JourneyFixtureSavedViewLimits = {
  configuration_version: "journey.browser-fixture.saved-views.v1",
  max_pending_reservations: 8,
  max_pending_operations: 8,
  max_views: 4,
};
it("plans explicit saved-view capacity without IO and preserves the absent-option plan", async () => {
  const { deps } = setup();
  const plan = await runJourneyBrowserFixture(
    { ...opts, argv: [], saved_view_limits: savedViewLimits },
    deps,
  );
  expect(plan.saved_view_limits).toEqual(savedViewLimits);
  expect(deps.authorizeApply).not.toHaveBeenCalled();
  expect(deps.provisioning.createOrganization).not.toHaveBeenCalled();
  expect(await runJourneyBrowserFixture({ ...opts, argv: [] }, deps)).not.toHaveProperty(
    "saved_view_limits",
  );
});
it("requires exact technical limits and the opt-in adapter before writes", async () => {
  for (const invalid of [
    null,
    true,
    {},
    { ...savedViewLimits, max_views: 5 },
    { ...savedViewLimits, max_pending_reservations: 9 },
    { ...savedViewLimits, max_pending_operations: 9 },
    { ...savedViewLimits, configuration_version: "business-default" },
    { ...savedViewLimits, grant: true },
  ]) {
    const { deps } = setup();
    await expect(
      runJourneyBrowserFixture({ ...opts, saved_view_limits: invalid } as never, deps),
    ).rejects.toThrow("journey_fixture_invalid_options");
    expect(deps.authorizeApply).not.toHaveBeenCalled();
  }
  const { deps } = setup();
  await expect(
    runJourneyBrowserFixture({ ...opts, saved_view_limits: savedViewLimits }, deps),
  ).rejects.toThrow("journey_fixture_adapters_required");
  expect(deps.provisioning.createOrganization).not.toHaveBeenCalled();
});
it("carries capacity through authorization, receipt, provisioning and readback before publication", async () => {
  const { deps } = setup();
  deps.provisioning.createSavedViewLimits = vi.fn(async () => undefined);
  const result = await runJourneyBrowserFixture(
    { ...opts, saved_view_limits: savedViewLimits },
    deps,
  );
  expect(result.saved_view_limits).toEqual(savedViewLimits);
  expect(deps.authorizeApply).toHaveBeenCalledWith(
    expect.objectContaining({ saved_view_limits: savedViewLimits }),
  );
  expect(deps.provisioning.createSavedViewLimits).toHaveBeenCalledWith({
    organization_id: result.organization_id,
    limits: savedViewLimits,
  });
  expect(deps.provisioning.verifyProvisioned).toHaveBeenCalledWith(
    expect.objectContaining({ saved_view_limits: savedViewLimits }),
  );
  expect(result.completed.indexOf("saved_view_limits")).toBeLessThan(
    result.completed.indexOf("readback"),
  );
  expect(result.completed.indexOf("readback")).toBeLessThan(result.completed.indexOf("event_0"));
});

const sharedTestTarget = {
  kind: "shared_local_fixture_tenant" as const,
  human_approval_id: "unit-test-only-no-real-approval",
  approved_packet_sha256: "a".repeat(64),
  fixture_id: fixtureId,
  organization_slug: `journey-browser-${fixtureId}`,
  isolation_exception: "shared_app_auth_database" as const,
  retention: "complete_and_partial_fixture_state" as const,
};
it("plans each requested destination without IO or approved-target claims", async () => {
  for (const kind of ["exclusive_pg_harness", "shared_local_fixture_tenant"] as const) {
    const { deps } = setup();
    const plan = await runJourneyBrowserFixture(
      { ...opts, requested_target_kind: kind, argv: [] },
      deps,
    );
    expect(plan.requested_target_kind).toBe(kind);
    expect(plan).not.toHaveProperty("approved_target");
    expect(deps.authorizeApply).not.toHaveBeenCalled();
    expect(deps.provisioning.createOrganization).not.toHaveBeenCalled();
  }
  for (const kind of [undefined, "isolated", true]) {
    const { deps } = setup();
    await expect(
      runJourneyBrowserFixture({ ...opts, requested_target_kind: kind } as never, deps),
    ).rejects.toThrow("journey_fixture_invalid_options");
    expect(deps.authorizeApply).not.toHaveBeenCalled();
  }
});
it("refuses legacy isolation and malformed exclusive/shared scope before writes", async () => {
  const targets = [
    undefined,
    { kind: "unknown" },
    {
      kind: "exclusive_pg_harness",
      harness_id: "h",
      evidence_id: "",
      channels: "auth_stub_rest_sql_no_live_app",
    },
    { kind: "exclusive_pg_harness", harness_id: "h", evidence_id: "e", channels: "live_app" },
    { ...sharedTestTarget, human_approval_id: "" },
    { ...sharedTestTarget, approved_packet_sha256: "bad" },
    { ...sharedTestTarget, fixture_id: randomUUID() },
    { ...sharedTestTarget, organization_slug: "another-tenant" },
    { ...sharedTestTarget, isolation_exception: undefined },
    { ...sharedTestTarget, retention: undefined },
    { ...sharedTestTarget, extra_authority: true },
  ];
  for (const target of targets) {
    const { deps, environment, calls } = setup();
    environment.approved_target = target as never;
    if (target === undefined) Object.assign(environment, { isolated: true });
    await expect(
      runJourneyBrowserFixture(
        {
          ...opts,
          requested_target_kind:
            target?.kind === "exclusive_pg_harness"
              ? "exclusive_pg_harness"
              : "shared_local_fixture_tenant",
        },
        deps,
      ),
    ).rejects.toThrow("journey_fixture_environment_forbidden");
    expect(deps.provisioning.createOrganization).not.toHaveBeenCalled();
    expect(calls).toEqual([]);
  }
});
it("trusted synthetic shared scope is bound to the request and retained in partial receipts", async () => {
  const { deps, environment } = setup();
  environment.approved_target = sharedTestTarget;
  const sharedOpts = { ...opts, requested_target_kind: "shared_local_fixture_tenant" as const };
  vi.mocked(deps.provisioning.verifyProvisioned).mockResolvedValue(false);
  await expect(runJourneyBrowserFixture(sharedOpts, deps)).rejects.toMatchObject({
    receipt: {
      requested_target_kind: "shared_local_fixture_tenant",
      approved_target: sharedTestTarget,
      mode: "partial",
    },
  });
  expect(deps.authorizeApply).toHaveBeenCalledWith(
    expect.objectContaining({ requested_target_kind: "shared_local_fixture_tenant" }),
  );
  // Metadata bem-formada não sobrepõe recusa do callback confiável.
  vi.mocked(deps.authorizeApply).mockResolvedValue(null);
  vi.mocked(deps.provisioning.createOrganization).mockClear();
  await expect(runJourneyBrowserFixture(sharedOpts, deps)).rejects.toThrow(
    "journey_fixture_environment_forbidden",
  );
  expect(deps.provisioning.createOrganization).not.toHaveBeenCalled();
});
it("rejects an exclusive receipt for a shared request and vice versa", async () => {
  const { deps, environment } = setup();
  await expect(
    runJourneyBrowserFixture(
      { ...opts, requested_target_kind: "shared_local_fixture_tenant" },
      deps,
    ),
  ).rejects.toThrow("journey_fixture_environment_forbidden");
  environment.approved_target = sharedTestTarget;
  await expect(runJourneyBrowserFixture(opts, deps)).rejects.toThrow(
    "journey_fixture_environment_forbidden",
  );
  expect(deps.provisioning.createOrganization).not.toHaveBeenCalled();
});

it("callback mutation cannot rewrite validated parameters, limits or requested target", async () => {
  const { deps, environment } = setup();
  deps.provisioning.createSavedViewLimits = vi.fn(async () => undefined);
  vi.mocked(deps.authorizeApply).mockImplementation(async (input) => {
    Object.assign(input.parameters, { window_ms: 120000, run_ttl_ms: 1, cursor_ttl_ms: 1 });
    Object.assign(input.saved_view_limits!, { max_views: 100, configuration_version: "tampered" });
    input.requested_target_kind = "shared_local_fixture_tenant";
    return environment;
  });
  const result = await runJourneyBrowserFixture(
    { ...opts, saved_view_limits: savedViewLimits },
    deps,
  );
  const config = vi.mocked(deps.provisioning.createConfiguration).mock.calls[0]![0];
  expect(config.policy.window_ms).toBe(60000);
  expect(config.retention.run_ttl_ms).toBe(3600000);
  expect(config.retention.cursor_ttl_ms).toBe(60000);
  expect(deps.provisioning.createSavedViewLimits).toHaveBeenCalledWith({
    organization_id: result.organization_id,
    limits: savedViewLimits,
  });
  expect(result.saved_view_limits).toEqual(savedViewLimits);
  expect(result.requested_target_kind).toBe("exclusive_pg_harness");
  expect(result.approved_target?.kind).toBe("exclusive_pg_harness");
});
