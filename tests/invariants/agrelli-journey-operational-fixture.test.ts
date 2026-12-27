/** PG15 real only via official harness. Auth stub/REST SQL are test adapters, NOT live Auth/HTTP. */
import { randomUUID } from "node:crypto";
import pg from "pg";
import { afterAll, beforeAll, expect, it } from "vitest";
import {
  runAuthorizedJourneyFixture,
  type JourneyOperationalContext,
} from "../../scripts/agrelli-journey-operational-adapter";
import {
  JourneyFixtureFailure,
  type JourneyFixtureSavedViewLimits,
  type JourneyFixtureReceipt,
} from "../../scripts/agrelli-journey-browser-fixture";
import { dispatchAnalytics } from "../../lib/agrelli/journey/analytics/transport";
import {
  analyticsResultSchema,
  analyticsEvidencePageSchema,
} from "../../lib/agrelli/journey/analytics/contract";
import { analyticsEpisodeFactsResponseSchema } from "../../lib/agrelli/journey/analytics/investigator-contract";
import { journeyConfigurationSchema } from "../../lib/agrelli/journey/analytics/configuration-contract";
import type { JourneyStorageDependencies } from "../../lib/agrelli/journey/analytics/run-store";
if (
  !process.env.TEST_DB_CONTAINER?.startsWith("deskcomm-test-db-") ||
  !process.env.TEST_DB_PORT ||
  !process.env.TEST_DB_TEMPLATE
)
  throw new Error("use official isolated pnpm test:db");
const port = Number(process.env.TEST_DB_PORT);
if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error("invalid harness port");
const pool = new pg.Pool({
  connectionString: `postgresql://postgres:postgres@127.0.0.1:${port}/postgres`,
});
afterAll(async () => pool.end());
beforeAll(async () => {
  expect(
    Number((await pool.query("show server_version_num")).rows[0].server_version_num),
  ).toBeGreaterThanOrEqual(150000);
  expect(
    Number((await pool.query("show server_version_num")).rows[0].server_version_num),
  ).toBeLessThan(160000);
});
const parameters = {
  window_ms: 60000 as const,
  run_ttl_ms: 3600000 as const,
  cursor_ttl_ms: 60000 as const,
};
function context(
  fault?: "catalog" | "configuration" | "membership" | "limits_check" | "limits_readback",
) {
  let connects = 0,
    releases = 0,
    authCreates = 0,
    altered = false;
  const sql: string[] = [];
  const failureCodes: string[] = [];
  // Synthetic adapters execute SQL against the harness Auth stub/organizations. No client/fetch/Auth service.
  const admin = {
    auth: {
      admin: {
        createUser: async (input: { email: string; user_metadata: object }) => {
          authCreates++;
          const id = randomUUID();
          await pool.query(
            "insert into auth.users(id,email,raw_user_meta_data) values($1::uuid,$2,$3::jsonb)",
            [id, input.email, JSON.stringify(input.user_metadata)],
          );
          return { data: { user: { id } }, error: null };
        },
        getUserById: async (id: string) => ({
          data: {
            user: (await pool.query("select id,email from auth.users where id=$1::uuid", [id]))
              .rows[0],
          },
          error: null,
        }),
      },
    },
    from: (table: string) => {
      if (table !== "organizations") throw new Error("test REST scope");
      return {
        select: () => ({
          eq: (column: string, id: string) => {
            if (column !== "id") throw new Error("test REST scope");
            return {
              single: async () => ({
                data: (
                  await pool.query(
                    "select id,slug,display_name,legal_name,timezone,locale,onboarded_at from public.organizations where id=$1::uuid",
                    [id],
                  )
                ).rows[0],
                error: null,
              }),
            };
          },
        }),
      };
    },
  };
  const trusted: JourneyOperationalContext = {
    admin: admin as never,
    authorizeApply: async () => ({
      approved_target: {
        kind: "exclusive_pg_harness",
        harness_id: process.env.TEST_DB_CONTAINER!,
        evidence_id: "official-harness-invocation",
        channels: "auth_stub_rest_sql_no_live_app",
      },
      environment_id: "isolated-pg15-harness-no-live-auth",
      app_origin: "http://localhost:1",
      auth_origin: "http://127.0.0.1:1",
      database: { host: "127.0.0.1", port, name: "postgres" },
    }),
    connectOwner: async () => {
      connects++;
      const client = await pool.connect();
      const actual = (
        client as unknown as {
          connectionParameters: { host: string; port: number; database: string };
        }
      ).connectionParameters;
      return {
        connectionParameters: actual,
        release: () => {
          releases++;
          client.release();
        },
        query: async (statement: string, args?: unknown[]) => {
          sql.push(statement);
          const values = args ? [...args] : undefined;
          // Fault alters one bound parameter; PostgreSQL itself enforces the constraint and transaction abort.
          if (
            !altered &&
            fault === "catalog" &&
            statement.startsWith("insert into agrelli_journey.page_versions")
          ) {
            altered = true;
            values![6] = "invalid-route-reference";
          }
          if (
            !altered &&
            fault === "configuration" &&
            statement.startsWith("insert into agrelli_journey.analytics_configurations")
          ) {
            altered = true;
            values![2] = randomUUID();
            values![3] = JSON.stringify({
              ...JSON.parse(values![3] as string),
              connection_id: values![2],
            });
          }
          if (
            !altered &&
            fault === "membership" &&
            statement.startsWith("select user_id,organization_id,role,accepted_at")
          ) {
            altered = true;
            await client.query(
              "update public.user_organizations set role='viewer' where user_id=$1::uuid",
              [values![0]],
            );
          }
          if (
            !altered &&
            fault === "limits_check" &&
            statement.startsWith("insert into agrelli_journey.saved_view_limits")
          ) {
            altered = true;
            values![4] = 0;
          }
          if (
            !altered &&
            fault === "limits_readback" &&
            statement.startsWith("select organization_id,configuration_version,max_pending")
          ) {
            altered = true;
            await client.query(
              "update agrelli_journey.saved_view_limits set max_views=5 where organization_id=$1::uuid",
              [values![0]],
            );
          }
          try {
            return await client.query(statement, values);
          } catch (error) {
            if (error instanceof Error && "code" in error) failureCodes.push(String(error.code));
            throw error;
          }
        },
      };
    },
  };
  return { trusted, sql, failureCodes, stats: () => ({ connects, releases, authCreates }) };
}
const options = (fixtureId = randomUUID()) => ({
  requested_target_kind: "exclusive_pg_harness" as const,
  argv: ["--apply"],
  fixtureId,
  parameters,
  password: "synthetic-in-memory-not-auth-live",
  now: () => new Date(),
});
async function applied() {
  const ctx = context();
  const receipt = await runAuthorizedJourneyFixture(options(), ctx.trusted);
  expect(receipt.mode).toBe("applied");
  return { ctx, receipt };
}
async function count(table: string, org: string) {
  const allowed = [
    "agrelli_journey.sites",
    "agrelli_journey.site_connection_bindings",
    "agrelli_journey.page_definitions",
    "agrelli_journey.page_versions",
    "agrelli_journey.analytics_configurations",
    "agrelli_source.payload_artifacts",
    "agrelli_journey.arrival_page_sources",
    "agrelli_journey.saved_view_limits",
    "agrelli_journey.saved_views",
    "agrelli_journey.saved_view_versions",
    "agrelli_journey.saved_view_grants",
    "agrelli_journey.saved_view_operations",
  ];
  if (!allowed.includes(table)) throw new Error("count scope");
  return Number(
    (await pool.query(`select count(*) n from ${table} where organization_id=$1::uuid`, [org]))
      .rows[0].n,
  );
}
function storage(receipt: JourneyFixtureReceipt) {
  let connections = 0;
  const deps: JourneyStorageDependencies = {
    authorize: async () => {
      const m = await pool.query(
        "select organization_id from public.user_organizations where user_id=$1::uuid and organization_id=$2::uuid and role='agent' and revoked_at is null and accepted_at is not null",
        [receipt.user_id, receipt.organization_id],
      );
      return m.rows.length === 1 ? { organization_id: receipt.organization_id } : null;
    },
    connect: async () => {
      connections++;
      return pool.connect();
    },
  };
  return { deps, connections: () => connections };
}
async function execute(receipt: JourneyFixtureReceipt) {
  const cfg = journeyConfigurationSchema.parse(
    (
      await pool.query(
        "select configuration from agrelli_journey.analytics_configurations where organization_id=$1::uuid and id=$2::uuid",
        [receipt.organization_id, receipt.funnel_version_id],
      )
    ).rows[0].configuration,
  );
  const asof = (
    await pool.query(
      "select to_char(clock_timestamp() at time zone 'UTC','YYYY-MM-DD\"T\"HH24:MI:SS.US\"Z\"') t",
    )
  ).rows[0].t;
  const deps = storage(receipt);
  const response = await dispatchAnalytics(
    {
      operation: "execute",
      query: {
        contract_version: "agrelli.journey.analytics.v1",
        connection_id: cfg.connection_id,
        funnel_version_id: cfg.funnel_version_id,
        cohort: { from: cfg.analytic_origin, to: asof, timezone: "UTC" },
        as_of: asof,
        knowledge_mode: "as_known",
        policy: cfg.policy,
        entry_pages: cfg.entry_pages,
        target_pages: cfg.target_pages,
        attribution: "entry_client_declared",
        relation: "eventual_reach",
        filters: [],
      },
    },
    deps.deps,
  );
  expect(response.ok).toBe(true);
  if (!response.ok) throw new Error(response.code);
  return { result: analyticsResultSchema.parse(response.value), ...deps };
}
async function deniedSql(role: string, statement: string, values: unknown[] = []) {
  const c = await pool.connect();
  try {
    await c.query("begin");
    await c.query(`set local role ${role}`);
    await expect(c.query(statement, values)).rejects.toMatchObject({ code: "42501" });
  } finally {
    await c.query("rollback");
    c.release();
  }
}

it("dry-run and refused authorization do not connect or create an Auth stub user", async () => {
  const ctx = context();
  const opts = options();
  expect((await runAuthorizedJourneyFixture({ ...opts, argv: [] }, ctx.trusted)).mode).toBe(
    "dry_run",
  );
  ctx.trusted.authorizeApply = async () => null;
  await expect(runAuthorizedJourneyFixture(opts, ctx.trusted)).rejects.toThrow(
    "environment_forbidden",
  );
  expect(ctx.stats()).toEqual({ connects: 0, releases: 0, authCreates: 0 });
});
it("new tenant flows through real defaults/catalog/ingest and T06 retained run/evidence/facts", async () => {
  const { ctx, receipt } = await applied();
  expect(ctx.stats()).toEqual({ connects: 1, releases: 1, authCreates: 1 });
  expect(await count("agrelli_journey.page_definitions", receipt.organization_id)).toBe(2);
  expect(await count("agrelli_journey.page_versions", receipt.organization_id)).toBe(2);
  expect(await count("agrelli_journey.arrival_page_sources", receipt.organization_id)).toBe(3);
  expect(await count("agrelli_source.payload_artifacts", receipt.organization_id)).toBe(2);
  const { result, deps } = await execute(receipt);
  expect(result.totals.episodes_total).toBe(2);
  expect(result.totals.matured_reached + result.totals.open_reached).toBe(1);
  const read = await dispatchAnalytics({ operation: "read_run", run_id: result.run.run_id }, deps);
  expect(read).toEqual({ ok: true, value: result });
  let cursor: string | null = null;
  const episodes: string[] = [];
  do {
    const response = await dispatchAnalytics(
      {
        operation: "evidence",
        request: { run_id: result.run.run_id, selection: { kind: "all" }, limit: 1, cursor },
      },
      deps,
    );
    expect(response.ok).toBe(true);
    if (!response.ok) throw new Error(response.code);
    const page = analyticsEvidencePageSchema.parse(response.value);
    expect(page.matched_total).toBe(2);
    episodes.push(...page.items.map((i) => i.episode_id));
    cursor = page.next_cursor;
  } while (cursor);
  expect(new Set(episodes).size).toBe(2);
  const facts = await dispatchAnalytics(
    {
      operation: "episode_facts",
      request: { run_id: result.run.run_id, episode_id: episodes[0], limit: 100, cursor: null },
    },
    deps,
  );
  expect(facts.ok).toBe(true);
  if (!facts.ok) throw new Error(facts.code);
  expect(analyticsEpisodeFactsResponseSchema.parse(facts.value).fact_digest).toBe(
    result.run.inputs.digest,
  );
});
it("duplicate fixture slug fails rather than reusing or overwriting the original tenant", async () => {
  const opts = options();
  const ctx = context();
  const first = await runAuthorizedJourneyFixture(opts, ctx.trusted);
  const second = context();
  let failure: unknown;
  try {
    await runAuthorizedJourneyFixture(opts, second.trusted);
  } catch (e) {
    failure = e;
  }
  expect(failure).toBeInstanceOf(JourneyFixtureFailure);
  expect((failure as JourneyFixtureFailure).stage).toBe("organization");
  expect(second.stats().authCreates).toBe(0);
  expect(
    (
      await pool.query("select id from public.organizations where slug=$1", [
        first.organization_slug,
      ])
    ).rows,
  ).toEqual([{ id: first.organization_id }]);
});
it("real catalog CHECK failure rolls back all catalog rows and preserves only partial owned state", async () => {
  const ctx = context("catalog");
  let failure: unknown;
  try {
    await runAuthorizedJourneyFixture(options(), ctx.trusted);
  } catch (e) {
    failure = e;
  }
  expect(failure).toBeInstanceOf(JourneyFixtureFailure);
  const partial = (failure as JourneyFixtureFailure).receipt;
  expect((failure as JourneyFixtureFailure).stage).toBe("catalog");
  for (const table of [
    "agrelli_journey.sites",
    "agrelli_journey.site_connection_bindings",
    "agrelli_journey.page_definitions",
    "agrelli_journey.page_versions",
    "agrelli_journey.analytics_configurations",
    "agrelli_source.payload_artifacts",
  ])
    expect(await count(table, partial.organization_id)).toBe(0);
  expect(ctx.sql.at(-1)).toBe("rollback");
  expect(ctx.failureCodes).toEqual(["23514"]);
  expect(ctx.stats().releases).toBe(1);
});
it("real configuration FK failure rolls back configuration without discarding the catalog or publishing FP", async () => {
  const ctx = context("configuration");
  let failure: unknown;
  try {
    await runAuthorizedJourneyFixture(options(), ctx.trusted);
  } catch (e) {
    failure = e;
  }
  expect(failure).toBeInstanceOf(JourneyFixtureFailure);
  const partial = (failure as JourneyFixtureFailure).receipt;
  expect((failure as JourneyFixtureFailure).stage).toBe("configuration");
  expect(await count("agrelli_journey.page_versions", partial.organization_id)).toBe(2);
  expect(await count("agrelli_journey.analytics_configurations", partial.organization_id)).toBe(0);
  expect(await count("agrelli_source.payload_artifacts", partial.organization_id)).toBe(0);
  expect(ctx.sql.at(-1)).toBe("rollback");
  expect(ctx.failureCodes).toEqual(["23503"]);
});
it("real ACL restricts worker to functions and rejects public-channel/private-table reads", async () => {
  const { receipt } = await applied();
  const { result } = await execute(receipt);
  for (const role of ["anon", "authenticated", "service_role"])
    await deniedSql(role, "select agrelli_journey.read_run_v1($1::uuid,$2::uuid)", [
      receipt.organization_id,
      result.run.run_id,
    ]);
  await deniedSql("agrelli_worker", "select * from agrelli_journey.analytics_configurations");
  await deniedSql("agrelli_worker", "select agrelli_journey.purge_retained_v1()");
  await deniedSql(
    "agrelli_worker",
    "insert into agrelli_journey.sites(organization_id,id,owner_key) values($1::uuid,$2::uuid,'fixture')",
    [receipt.organization_id, randomUUID()],
  );
  expect(
    (
      await pool.query(
        "select pg_get_userbyid(relowner) owner,relrowsecurity,relforcerowsecurity from pg_class where oid='agrelli_journey.page_versions'::regclass",
      )
    ).rows[0],
  ).toMatchObject({
    owner: "agrelli_fingerprint_owner",
    relrowsecurity: true,
    relforcerowsecurity: true,
  });
});
it("real membership downgrade invalidates exact readback before any artifact is received", async () => {
  const ctx = context("membership");
  let failure: unknown;
  try {
    await runAuthorizedJourneyFixture(options(), ctx.trusted);
  } catch (e) {
    failure = e;
  }
  expect(failure).toBeInstanceOf(JourneyFixtureFailure);
  expect((failure as JourneyFixtureFailure).stage).toBe("readback");
  expect(
    await count(
      "agrelli_source.payload_artifacts",
      (failure as JourneyFixtureFailure).receipt.organization_id,
    ),
  ).toBe(0);
});
it("T06 rechecks current membership before connection and cannot read another tenant run", async () => {
  const one = await applied(),
    two = await applied();
  const { result } = await execute(one.receipt);
  const other = storage(two.receipt);
  expect(
    await dispatchAnalytics({ operation: "read_run", run_id: result.run.run_id }, other.deps),
  ).toEqual({ ok: false, code: "not_found" });
  const current = storage(one.receipt);
  await pool.query(
    "update public.user_organizations set revoked_at=clock_timestamp() where user_id=$1::uuid and organization_id=$2::uuid",
    [one.receipt.user_id, one.receipt.organization_id],
  );
  expect(
    await dispatchAnalytics({ operation: "read_run", run_id: result.run.run_id }, current.deps),
  ).toEqual({ ok: false, code: "forbidden" });
  expect(current.connections()).toBe(0);
});

const savedViewLimits: JourneyFixtureSavedViewLimits = {
  configuration_version: "journey.browser-fixture.saved-views.v1",
  max_pending_reservations: 8,
  max_pending_operations: 8,
  max_views: 4,
};
it("explicit T13 capacity INSERT/readback is tenant-bound and does not issue views or grants", async () => {
  const prior = await applied();
  expect(await count("agrelli_journey.saved_view_limits", prior.receipt.organization_id)).toBe(0);
  const ctx = context();
  const receipt = await runAuthorizedJourneyFixture(
    { ...options(), saved_view_limits: savedViewLimits },
    ctx.trusted,
  );
  expect(receipt.mode).toBe("applied");
  expect(receipt.saved_view_limits).toEqual(savedViewLimits);
  expect(
    (
      await pool.query(
        "select organization_id,configuration_version,max_pending_reservations,max_pending_operations,max_views,capacity_revision from agrelli_journey.saved_view_limits where organization_id=$1::uuid",
        [receipt.organization_id],
      )
    ).rows,
  ).toEqual([
    {
      organization_id: receipt.organization_id,
      configuration_version: savedViewLimits.configuration_version,
      max_pending_reservations: "8",
      max_pending_operations: "8",
      max_views: "4",
      capacity_revision: "0",
    },
  ]);
  for (const table of [
    "saved_views",
    "saved_view_versions",
    "saved_view_grants",
    "saved_view_operations",
  ])
    expect(await count(`agrelli_journey.${table}`, receipt.organization_id)).toBe(0);
  expect(await count("agrelli_journey.saved_view_limits", prior.receipt.organization_id)).toBe(0);
  for (const role of ["anon", "authenticated", "service_role", "agrelli_worker"])
    await deniedSql(
      role,
      "select * from agrelli_journey.saved_view_limits where organization_id=$1::uuid",
      [receipt.organization_id],
    );
});
it("real capacity CHECK rollback and modified readback prevent publication without retry", async () => {
  for (const fault of ["limits_check", "limits_readback"] as const) {
    const ctx = context(fault);
    let failure: unknown;
    try {
      await runAuthorizedJourneyFixture(
        { ...options(), saved_view_limits: savedViewLimits },
        ctx.trusted,
      );
    } catch (e) {
      failure = e;
    }
    expect(failure).toBeInstanceOf(JourneyFixtureFailure);
    const partial = (failure as JourneyFixtureFailure).receipt;
    expect((failure as JourneyFixtureFailure).stage).toBe(
      fault === "limits_check" ? "saved_view_limits" : "readback",
    );
    expect(await count("agrelli_source.payload_artifacts", partial.organization_id)).toBe(0);
    expect(
      ctx.sql.filter((sql) => sql.startsWith("insert into agrelli_journey.saved_view_limits")),
    ).toHaveLength(1);
    expect(ctx.stats().releases).toBe(1);
    if (fault === "limits_check") {
      expect(ctx.failureCodes).toEqual(["23514"]);
      expect(ctx.sql.at(-1)).toBe("rollback");
      expect(await count("agrelli_journey.saved_view_limits", partial.organization_id)).toBe(0);
    }
  }
});
