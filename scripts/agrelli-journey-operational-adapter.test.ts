// @vitest-environment node
import { expect, it, vi } from "vitest";
import { randomUUID } from "node:crypto";
import {
  runAuthorizedJourneyFixture,
  type JourneyOperationalContext,
} from "./agrelli-journey-operational-adapter";
import {
  JourneyFixtureFailure,
  type JourneyFixtureSavedViewLimits,
} from "./agrelli-journey-browser-fixture";
const options = {
  requested_target_kind: "exclusive_pg_harness" as const,
  argv: ["--apply"],
  fixtureId: "10000000-0000-4000-8000-000000000001",
  parameters: {
    window_ms: 60000 as const,
    run_ttl_ms: 3600000 as const,
    cursor_ttl_ms: 60000 as const,
  },
  password: "synthetic-test-password-only",
  now: () => new Date("2026-10-02T15:00:00Z"),
};
function setup(poison?: string) {
  const events: string[] = [];
  const queries: { sql: string; values?: unknown[] }[] = [];
  const tables: Record<string, Record<string, unknown>[]> = {};
  const rows = (table: string) => (tables[table] ??= []);
  const client = {
    connectionParameters: { host: "127.0.0.1", port: 54322, database: "postgres" },
    release: vi.fn(() => {
      events.push("release");
    }),
    query: vi.fn(async (sql: string, values?: unknown[]) => {
      queries.push({ sql, values });
      events.push(sql);
      if (
        poison === "catalog_failure" &&
        sql.startsWith("insert into agrelli_journey.page_versions")
      )
        throw new Error("secret-SQL-provider-detail");
      if (
        poison === "limits_insert" &&
        sql.startsWith("insert into agrelli_journey.saved_view_limits")
      )
        throw new Error("private-capacity-insert-error");
      if (sql.includes("agrelli_provider_connection_360_v1")) {
        const id = randomUUID();
        rows("integration.provider_connections").push({
          id,
          organization_id: values![0],
          provider: "fingerprint",
          workspace_reference: values![1],
          environment_reference: values![2],
          region: values![3],
          identifier_key_version: values![4],
          enabled: true,
        });
        return { rows: [{ id }] };
      }
      if (sql.includes("agrelli_fingerprint_capture_360_v1"))
        return { rows: [{ result: { artifact_id: randomUUID(), receipt_id: randomUUID() } }] };
      if (sql.includes("publish_source_v1")) return { rows: [] };
      const insert = /^insert into ([\w.]+)\(([^)]+)\)/.exec(sql);
      if (insert) {
        const record = Object.fromEntries(
          insert[2]!
            .split(",")
            .map((key, i) => [
              key,
              key === "configuration" ? JSON.parse(values![i] as string) : values![i],
            ]),
        );
        if (insert[1] === "agrelli_journey.page_versions")
          Object.assign(record, { valid_to: null, revoked: false, supersedes_version_id: null });
        rows(insert[1]!).push(record);
        return { rows: sql.endsWith("returning id") ? [{ id: record.id }] : [] };
      }
      const select = /^select (.+) from ([\w.]+)/.exec(sql);
      if (select) {
        let records = rows(select[2]!).map((r) => ({ ...r }));
        if (poison === "membership" && select[2] === "public.user_organizations")
          records.push({ ...records[0], organization_id: randomUUID() });
        if (poison === "configuration" && select[2] === "agrelli_journey.analytics_configurations")
          records[0] = {
            ...records[0],
            configuration: {
              ...(records[0]!.configuration as object),
              configuration_version: "tampered",
            },
          };
        if (poison === "page" && select[2] === "agrelli_journey.page_versions")
          records[0] = { ...records[0], route_reference: "a".repeat(64) };
        if (select[2] === "agrelli_journey.saved_view_limits") {
          if (poison === "limits_missing") records = [];
          else if (poison === "limits_duplicate") records.push({ ...records[0] });
          else if (poison?.startsWith("limits_"))
            records[0] = { ...records[0], [poison.slice(7)]: "tampered" };
        }
        if (poison === "auth_pg" && select[2] === "auth.users") records = [];
        if (sql.includes("order by id"))
          records.sort((a, b) => String(a.id).localeCompare(String(b.id)));
        return {
          rows: records.map((r) =>
            Object.fromEntries(select[1]!.split(",").map((key) => [key, r[key]])),
          ),
        };
      }
      return { rows: [] };
    }),
  };
  const admin = {
    auth: {
      admin: {
        createUser: vi.fn(async (input: { email: string }) => {
          const id = randomUUID();
          rows("auth.users").push({ id, email: input.email });
          return { data: { user: { id } }, error: null };
        }),
        getUserById: vi.fn(async (id: string) => ({
          data: { user: rows("auth.users").find((r) => r.id === id) },
          error: null,
        })),
      },
    },
    from: vi.fn(() => ({
      select: () => ({
        eq: () => ({
          single: async () => ({
            data: poison === "rest" ? null : rows("public.organizations")[0],
            error: null,
          }),
        }),
      }),
    })),
  };
  const context: JourneyOperationalContext = {
    admin: admin as never,
    authorizeApply: vi.fn(async () => {
      events.push("authorize");
      return {
        approved_target: {
          kind: "exclusive_pg_harness" as const,
          harness_id: "unit-only-harness",
          evidence_id: "unit-only-evidence",
          channels: "auth_stub_rest_sql_no_live_app" as const,
        },
        environment_id: "approved-local-instance",
        app_origin: "http://localhost:3020",
        auth_origin: "http://127.0.0.1:54321",
        database: { host: "127.0.0.1", port: 54322, name: "postgres" },
      };
    }),
    connectOwner: vi.fn(async () => {
      events.push("connect");
      return client;
    }),
  };
  return { context, client, queries, events, admin };
}
it("dry-run does zero IO, authorization or connection acquisition", async () => {
  const { context } = setup();
  expect(
    (await runAuthorizedJourneyFixture({ ...options, argv: ["--apply=false"] }, context)).mode,
  ).toBe("dry_run");
  expect(context.authorizeApply).not.toHaveBeenCalled();
  expect(context.connectOwner).not.toHaveBeenCalled();
});
it("rejects invalid options/authorization before connecting and never logs target details", async () => {
  const { context } = setup();
  await expect(
    runAuthorizedJourneyFixture({ ...options, password: "short" }, context),
  ).rejects.toThrow("journey_fixture_invalid_options");
  expect(context.authorizeApply).not.toHaveBeenCalled();
  vi.mocked(context.authorizeApply).mockResolvedValue(null);
  await expect(runAuthorizedJourneyFixture(options, context)).rejects.toThrow(
    "journey_fixture_environment_forbidden",
  );
  expect(context.connectOwner).not.toHaveBeenCalled();
  vi.mocked(context.authorizeApply).mockRejectedValue(new Error("private-secret-target"));
  await expect(runAuthorizedJourneyFixture(options, context)).rejects.toThrow(
    "journey_fixture_environment_unavailable",
  );
});
it("performs real parameterized INSERT setup and exact cross-channel readback before publication", async () => {
  const { context, client, queries, events, admin } = setup();
  const result = await runAuthorizedJourneyFixture(options, context);
  expect(result.mode).toBe("applied");
  expect(events.slice(0, 2)).toEqual(["authorize", "connect"]);
  expect(client.release).toHaveBeenCalledTimes(1);
  expect(admin.auth.admin.getUserById).toHaveBeenCalledWith(result.user_id);
  expect(admin.from).toHaveBeenCalledWith("organizations");
  const configRead = queries.findIndex((q) =>
    q.sql.startsWith("select id,connection_id,configuration"),
  );
  const firstPublication = queries.findIndex((q) => q.sql.includes("publish_source_v1"));
  expect(configRead).toBeGreaterThan(0);
  expect(firstPublication).toBeGreaterThan(configRead);
  expect(
    queries.filter((q) => q.sql.startsWith("insert into agrelli_journey.page_versions")),
  ).toHaveLength(2);
  expect(queries.filter((q) => q.sql.includes("publish_source_v1"))).toHaveLength(2);
  expect(
    queries.some((q) =>
      /on conflict|update |delete |truncate|grant |alter |disable trigger|refresh/i.test(q.sql),
    ),
  ).toBe(false);
  expect(
    queries
      .filter((q) => q.sql.startsWith("insert"))
      .every((q) => q.sql.includes("$1") && q.values?.length),
  ).toBe(true);
  expect(JSON.stringify(result)).not.toContain(options.password);
});
it("refuses REST/Auth/PG membership/page/configuration tampering before any FP writes", async () => {
  for (const poison of ["rest", "auth_pg", "membership", "page", "configuration"]) {
    const { context, queries, client } = setup(poison);
    let failure: unknown;
    try {
      await runAuthorizedJourneyFixture(options, context);
    } catch (e) {
      failure = e;
    }
    expect(failure).toBeInstanceOf(JourneyFixtureFailure);
    expect((failure as JourneyFixtureFailure).stage).toBe("readback");
    expect(
      queries.some(
        (q) => q.sql.includes("fingerprint_capture") || q.sql.includes("publish_source"),
      ),
    ).toBe(false);
    expect(client.release).toHaveBeenCalledTimes(1);
  }
});
it("catalog failure rolls back, retains owned receipt and releases without retry", async () => {
  const { context, queries, client } = setup("catalog_failure");
  let failure: unknown;
  try {
    await runAuthorizedJourneyFixture(options, context);
  } catch (e) {
    failure = e;
  }
  expect(failure).toBeInstanceOf(JourneyFixtureFailure);
  expect((failure as JourneyFixtureFailure).stage).toBe("catalog");
  expect(queries.at(-1)?.sql).toBe("rollback");
  expect(queries.filter((q) => q.sql.startsWith("insert into agrelli_journey.sites"))).toHaveLength(
    1,
  );
  expect(client.release).toHaveBeenCalledTimes(1);
  expect(JSON.stringify(failure)).not.toContain("secret-SQL");
});
it("actual PG target mismatch releases and fails before creating a tenant", async () => {
  const { context, client, queries } = setup();
  client.connectionParameters.port = 1;
  await expect(runAuthorizedJourneyFixture(options, context)).rejects.toThrow(
    "journey_fixture_preflight_failed",
  );
  expect(queries).toEqual([]);
  expect(client.release).toHaveBeenCalledTimes(1);
});

it("release failure preserves the owned receipt instead of losing partial-state identifiers", async () => {
  const { context, client } = setup();
  client.release.mockImplementation(() => {
    throw new Error("private-release-details");
  });
  let failure: unknown;
  try {
    await runAuthorizedJourneyFixture(options, context);
  } catch (e) {
    failure = e;
  }
  expect(failure).toBeInstanceOf(JourneyFixtureFailure);
  expect((failure as JourneyFixtureFailure).stage).toBe("release");
  expect((failure as JourneyFixtureFailure).receipt.organization_id).toBeTruthy();
  expect((failure as JourneyFixtureFailure).receipt.mode).toBe("partial");
  expect(failure).toHaveProperty("release_failed", true);
  expect(JSON.stringify(failure)).not.toContain("private-release");
  expect(client.release).toHaveBeenCalledTimes(1);
});

const savedViewLimits: JourneyFixtureSavedViewLimits = {
  configuration_version: "journey.browser-fixture.saved-views.v1",
  max_pending_reservations: 8,
  max_pending_operations: 8,
  max_views: 4,
};
it("opt-in plans capacity with zero IO and never seeds capacity when absent", async () => {
  const { context, queries } = setup();
  const plan = await runAuthorizedJourneyFixture(
    { ...options, argv: [], saved_view_limits: savedViewLimits },
    context,
  );
  expect(plan.saved_view_limits).toEqual(savedViewLimits);
  expect(context.authorizeApply).not.toHaveBeenCalled();
  expect(context.connectOwner).not.toHaveBeenCalled();
  await runAuthorizedJourneyFixture(options, context);
  expect(queries.some((q) => q.sql.includes("saved_view"))).toBe(false);
});
it("inserts technical capacity once into the new approved tenant and reads back before FP", async () => {
  const { context, queries } = setup();
  const result = await runAuthorizedJourneyFixture(
    { ...options, saved_view_limits: savedViewLimits },
    context,
  );
  expect(result.saved_view_limits).toEqual(savedViewLimits);
  expect(context.authorizeApply).toHaveBeenCalledWith(
    expect.objectContaining({ saved_view_limits: savedViewLimits }),
  );
  const inserts = queries.filter((q) =>
    q.sql.startsWith("insert into agrelli_journey.saved_view_limits"),
  );
  expect(inserts).toHaveLength(1);
  expect(inserts[0]!.values).toEqual([
    result.organization_id,
    savedViewLimits.configuration_version,
    8,
    8,
    4,
    0,
  ]);
  expect(
    queries.findIndex((q) =>
      q.sql.startsWith("select organization_id,configuration_version,max_pending"),
    ),
  ).toBeLessThan(queries.findIndex((q) => q.sql.includes("fingerprint_capture")));
  expect(queries.some((q) => /on conflict|update |grant |saved_view_grants/i.test(q.sql))).toBe(
    false,
  );
});
it("rejects missing/duplicate/adulterated capacity readback and insert failure without publication/retry", async () => {
  for (const poison of [
    "limits_missing",
    "limits_duplicate",
    "limits_organization_id",
    "limits_configuration_version",
    "limits_max_pending_reservations",
    "limits_max_pending_operations",
    "limits_max_views",
    "limits_capacity_revision",
    "limits_insert",
  ]) {
    const { context, queries, client } = setup(poison);
    let failure: unknown;
    try {
      await runAuthorizedJourneyFixture(
        { ...options, saved_view_limits: savedViewLimits },
        context,
      );
    } catch (e) {
      failure = e;
    }
    expect(failure).toBeInstanceOf(JourneyFixtureFailure);
    expect((failure as JourneyFixtureFailure).stage).toBe(
      poison === "limits_insert" ? "saved_view_limits" : "readback",
    );
    expect((failure as JourneyFixtureFailure).receipt.saved_view_limits).toEqual(savedViewLimits);
    expect(queries.some((q) => q.sql.includes("fingerprint_capture"))).toBe(false);
    expect(
      queries.filter((q) => q.sql.startsWith("insert into agrelli_journey.saved_view_limits")),
    ).toHaveLength(1);
    if (poison === "limits_insert") expect(queries.at(-1)!.sql).toBe("rollback");
    expect(client.release).toHaveBeenCalledTimes(1);
  }
});

const sharedTestTarget = {
  kind: "shared_local_fixture_tenant" as const,
  human_approval_id: "unit-test-only-no-real-approval",
  approved_packet_sha256: "a".repeat(64),
  fixture_id: options.fixtureId,
  organization_slug: `journey-browser-${options.fixtureId}`,
  isolation_exception: "shared_app_auth_database" as const,
  retention: "complete_and_partial_fixture_state" as const,
};
it("shared dry-run requires a requested kind and claims no authorization or isolation", async () => {
  const { context } = setup();
  const plan = await runAuthorizedJourneyFixture(
    { ...options, argv: [], requested_target_kind: "shared_local_fixture_tenant" },
    context,
  );
  expect(plan.requested_target_kind).toBe("shared_local_fixture_tenant");
  expect(plan).not.toHaveProperty("approved_target");
  expect(context.authorizeApply).not.toHaveBeenCalled();
  expect(context.connectOwner).not.toHaveBeenCalled();
  await expect(
    runAuthorizedJourneyFixture({ ...options, requested_target_kind: undefined } as never, context),
  ).rejects.toThrow("journey_fixture_invalid_options");
  expect(context.authorizeApply).not.toHaveBeenCalled();
});
it("refuses missing/legacy/mismatched target approval before acquiring an owner connection", async () => {
  for (const target of [
    undefined,
    { ...sharedTestTarget, human_approval_id: "" },
    { ...sharedTestTarget, fixture_id: randomUUID() },
    { ...sharedTestTarget, organization_slug: "other" },
    { ...sharedTestTarget, isolation_exception: undefined },
    { ...sharedTestTarget, approved_packet_sha256: "bad" },
    {
      kind: "exclusive_pg_harness",
      harness_id: "h",
      evidence_id: "",
      channels: "auth_stub_rest_sql_no_live_app",
    },
    {
      kind: "exclusive_pg_harness",
      harness_id: "h",
      evidence_id: "e",
      channels: "auth_stub_rest_sql_no_live_app",
    },
  ]) {
    const { context, client } = setup();
    const original = await context.authorizeApply({
      fixture_id: options.fixtureId,
      requested_target_kind: "shared_local_fixture_tenant",
      parameters: options.parameters,
      retain_partial_state: true,
    });
    vi.mocked(context.authorizeApply).mockResolvedValue({
      ...original!,
      approved_target: target,
      ...(target === undefined ? { isolated: true } : {}),
    } as never);
    await expect(
      runAuthorizedJourneyFixture(
        { ...options, requested_target_kind: "shared_local_fixture_tenant" },
        context,
      ),
    ).rejects.toThrow("journey_fixture_environment_forbidden");
    expect(context.connectOwner).not.toHaveBeenCalled();
    expect(client.query).not.toHaveBeenCalled();
  }
});
it("synthetic shared approval is only returned by the trusted callback and never grants or migrates", async () => {
  const { context, queries } = setup();
  const environment = await context.authorizeApply({
    fixture_id: options.fixtureId,
    requested_target_kind: "shared_local_fixture_tenant",
    parameters: options.parameters,
    retain_partial_state: true,
  });
  vi.mocked(context.authorizeApply).mockResolvedValue({
    ...environment!,
    approved_target: sharedTestTarget,
  });
  const result = await runAuthorizedJourneyFixture(
    { ...options, requested_target_kind: "shared_local_fixture_tenant" },
    context,
  );
  expect(result.approved_target).toEqual(sharedTestTarget);
  expect(
    queries.some((q) => /grant |alter |on conflict|update |delete |truncate/i.test(q.sql)),
  ).toBe(false);
  const denied = setup();
  vi.mocked(denied.context.authorizeApply).mockResolvedValue(null);
  await expect(
    runAuthorizedJourneyFixture(
      { ...options, requested_target_kind: "shared_local_fixture_tenant" },
      denied.context,
    ),
  ).rejects.toThrow("journey_fixture_environment_forbidden");
  expect(denied.context.connectOwner).not.toHaveBeenCalled();
});

it("snapshots the invocation before callback IO and isolates all approval request fields", async () => {
  const { context, queries } = setup();
  const environment = await context.authorizeApply({
    fixture_id: options.fixtureId,
    requested_target_kind: "exclusive_pg_harness",
    parameters: options.parameters,
    retain_partial_state: true,
  });
  const ownOptions = {
    ...options,
    argv: [...options.argv],
    parameters: { ...options.parameters },
    saved_view_limits: { ...savedViewLimits },
  };
  vi.mocked(context.authorizeApply).mockImplementation(async (input) => {
    // Mutação do argumento e do caller durante await; nenhum deles é snapshot interno.
    Object.assign(input.parameters, { window_ms: 120000, run_ttl_ms: 1, cursor_ttl_ms: 1 });
    Object.assign(input.saved_view_limits!, { max_views: 100 });
    input.requested_target_kind = "shared_local_fixture_tenant";
    Object.assign(ownOptions.parameters, { window_ms: 120000, run_ttl_ms: 1 });
    Object.assign(ownOptions.saved_view_limits, { max_views: 100 });
    Object.assign(ownOptions, {
      requested_target_kind: "shared_local_fixture_tenant",
      fixtureId: randomUUID(),
    });
    ownOptions.argv.length = 0;
    return environment;
  });
  const result = await runAuthorizedJourneyFixture(ownOptions, context);
  const config = JSON.parse(
    queries.find((q) => q.sql.startsWith("insert into agrelli_journey.analytics_configurations"))!
      .values![3] as string,
  );
  expect(config.policy.window_ms).toBe(60000);
  expect(config.retention.run_ttl_ms).toBe(3600000);
  expect(config.retention.cursor_ttl_ms).toBe(60000);
  expect(result.saved_view_limits).toEqual(savedViewLimits);
  expect(result.requested_target_kind).toBe("exclusive_pg_harness");
  expect(result.fixture_id).toBe(options.fixtureId);
  expect(result.approved_target?.kind).toBe("exclusive_pg_harness");
  expect(
    queries.find((q) => q.sql.startsWith("insert into agrelli_journey.saved_view_limits"))!.values,
  ).toEqual([result.organization_id, savedViewLimits.configuration_version, 8, 8, 4, 0]);
});
