import { createHash, randomUUID } from "node:crypto";
import pg from "pg";
import { afterAll, expect, it } from "vitest";
import {
  readJourneyEpisodes,
  type JourneyEpisodeFunnel,
} from "../../lib/agrelli/journey/analytics/episodes";

import {
  createJourneyRun,
  journeyStorageTransaction,
} from "../../lib/agrelli/journey/analytics/run-store";
import {
  JOURNEY_RETAINED_VERSIONS,
  type JourneyConfiguration,
} from "../../lib/agrelli/journey/analytics/configuration";
import { ANALYTICS_INVESTIGATOR_CATALOG } from "../../lib/agrelli/journey/analytics/investigator-contract";
import { analyticsPageKey } from "../../lib/agrelli/journey/analytics/contract";
import {
  formatUtcMicroseconds,
  parseUtcMicroseconds,
} from "../../lib/agrelli/journey/analytics/time";
import type { AnalyticsQuery } from "../../lib/agrelli/journey/analytics/contract";
if (!process.env.TEST_DB_CONTAINER) throw new Error("use pnpm test:db");
const pool = new pg.Pool({
  connectionString: `postgresql://postgres:postgres@127.0.0.1:${process.env.TEST_DB_PORT}/postgres`,
});
afterAll(async () => {
  await pool.end();
});
const ref = (v: string) => createHash("sha256").update(v).digest("hex");
const origin = parseUtcMicroseconds("2026-01-01T00:00:00Z");
const at = (hour: number, microseconds = 0) =>
  formatUtcMicroseconds(origin + BigInt(hour) * 3_600_000_000n + BigInt(microseconds));
async function worker(sql: string, values: unknown[] = []) {
  const c = await pool.connect();
  try {
    await c.query("begin");
    await c.query("set local role agrelli_worker");
    const out = await c.query(sql, values);
    await c.query("commit");
    return out;
  } catch (e) {
    await c.query("rollback");
    throw e;
  } finally {
    c.release();
  }
}
async function fixture(existingOrganization?: string, runTtlMs = 3600000) {
  const org = existingOrganization ?? randomUUID(),
    funnel = randomUUID(),
    site = randomUUID(),
    binding = randomUUID();
  await pool.query(
    "insert into organizations(id,slug,legal_name,display_name) values($1,$2,'Synthetic','Synthetic') on conflict(id) do nothing",
    [org, `episodes-${org}`],
  );
  const connection = (
    await worker("select public.agrelli_provider_connection_360_v1($1,$2,$3,'us') id", [
      org,
      ref(org),
      ref(site),
    ])
  ).rows[0].id as string;
  await pool.query(
    "insert into agrelli_journey.sites(organization_id,id,owner_key) values($1,$2,'fixture')",
    [org, site],
  );
  await pool.query(
    "insert into agrelli_journey.site_connection_bindings(organization_id,id,connection_id,site_id,version,clock_domain) values($1,$2,$3,$4,'fixture.v1','fixture.clock')",
    [org, binding, connection, site],
  );
  const pages = [];
  for (const name of ["A", "B", "target"]) {
    const page = randomUUID(),
      version = randomUUID();
    await pool.query(
      "insert into agrelli_journey.page_definitions(organization_id,site_id,id) values($1,$2,$3)",
      [org, site, page],
    );
    await pool.query(
      "insert into agrelli_journey.page_versions(organization_id,id,site_id,page_id,binding_id,connection_id,route_reference,identifier_key_version,catalog_version,valid_from) values($1,$2,$3,$4,$5,$6,$7,'v1','fixture.v1','2025-01-01')",
      [org, version, site, page, binding, connection, ref(name)],
    );
    pages.push({ site_id: site, page_id: page, page_version_id: version });
  }
  const policy = {
    version: "fixture.v1",
    window_ms: 86_400_000,
    interval: "half_open",
    reentry: "first_eligible_anchor",
    reach: "strictly_after_anchor",
    time_basis: "client_occurred_at",
    identity_scope: "organization_connection_technical_identity_funnel",
  } as const;
  const config: JourneyEpisodeFunnel = {
    organization_id: org,
    connection_id: connection,
    funnel_version_id: funnel,
    configuration_version: "fixture.v1",
    analytic_origin: at(-24),
    policy,
    entry_pages: [pages[0]!, pages[1]!],
    target_pages: [pages[2]!],
    known_history_gaps: [],
  };
  const query: AnalyticsQuery = {
    contract_version: "agrelli.journey.analytics.v1",
    connection_id: connection,
    funnel_version_id: funnel,
    cohort: { from: at(-24), to: at(120), timezone: "UTC" },
    as_of: "2090-01-01T00:00:00Z",
    knowledge_mode: "as_known",
    policy,
    entry_pages: config.entry_pages,
    target_pages: config.target_pages,
    attribution: "entry_client_declared",
    relation: "eventual_reach",
    filters: [],
  };
  const read = (q: AnalyticsQuery = query, cfg = config) =>
    readJourneyEpisodes({ query: worker }, org, q, { resolveFunnel: async () => cfg });
  async function publish(
    rows: { at: string; page?: string; occurrence?: string; clock?: string }[],
    event = randomUUID(),
    adapter = "fixture.v1",
    visitor = "visitor",
    publicationBinding = binding,
    extra: Record<string, unknown[]> = {},
  ) {
    const payload = {
      contract_version: "fingerprint.ingest.360.v1",
      identifier_key_version: "v1",
      delivery_reference: ref(event + adapter),
      artifact: {
        ciphertext: Buffer.from("synthetic").toString("base64"),
        iv: Buffer.alloc(12).toString("base64"),
        auth_tag: Buffer.alloc(16).toString("base64"),
        key_version: "fixture",
        body_sha256: ref(event),
        byte_length: 9,
        body_fidelity: "semantic_json",
        api_format: "v4",
      },
      event: { event_reference: ref(event), visitor_reference: ref(visitor), occurred_at: at(0) },
      extraction: {
        adapter_version: adapter,
        schema_version: "fingerprint.extract.360.v1",
        coverage: [],
        projection: {
          identity: [
            {
              field: "visitor_id",
              source_path: "/identification/visitor_id",
              schema_path: "identification.visitor_id",
              availability: "available",
              reference: ref(visitor),
            },
          ],
        },
      },
      arrivals: rows.map((r, i) => ({
        occurrence_reference: ref(r.occurrence ?? `${event}-${i}`),
        occurred_at: r.at,
        clock_quality: r.clock ?? "browser_observation",
        basis: "explicit_occurrence",
        page_path: r.page === "B" ? "/aplicacao-vsl-v3" : "/aplicacao-vsl-v2",
      })),
    };
    Object.assign(payload.extraction.projection, extra);
    for (const arrival of payload.arrivals)
      Object.assign(arrival, {
        attribution: { campaign_reference: ref("campaign"), source: "meta", medium: "paid" },
      });
    const sources = rows.map((r, i) => ({
      occurrence_reference: payload.arrivals[i]!.occurrence_reference,
      binding_id: publicationBinding,
      route_reference: ref(r.page ?? "A"),
      identifier_key_version: "v1",
    }));
    const run = () =>
      worker("select agrelli_journey.publish_source_v1($1,$2,$3,$4) result", [
        org,
        connection,
        payload,
        JSON.stringify(sources),
      ]);
    await run();
    return { run, payload, sources };
  }
  const stored: JourneyConfiguration = {
    ...config,
    retention: {
      version: "fixture.retention.v1",
      run_ttl_ms: runTtlMs,
      cursor_ttl_ms: Math.min(60000, runTtlMs),
    },
    versions: { ...JOURNEY_RETAINED_VERSIONS, retention: "fixture.retention.v1" },
    labels: pages.map((page) => ({ page: analyticsPageKey(page), label: "Synthetic" })),
    investigator_catalog: ANALYTICS_INVESTIGATOR_CATALOG,
  };
  await pool.query(
    "insert into agrelli_journey.analytics_configurations(organization_id,id,connection_id,configuration) values($1,$2,$3,$4)",
    [org, funnel, connection, stored],
  );
  const dependencies = {
    authorize: async () => ({ organization_id: org }),
    connect: () => pool.connect(),
  };
  async function currentQuery() {
    return {
      ...query,
      as_of: (
        await pool.query(
          "select to_char(clock_timestamp() at time zone 'UTC','YYYY-MM-DD\"T\"HH24:MI:SS.US\"Z\"') t",
        )
      ).rows[0].t as string,
    };
  }
  return {
    org,
    connection,
    config: stored,
    query,
    read,
    publish,
    binding,
    pages,
    dependencies,
    currentQuery,
  };
}

import {
  queryJourneyEvidencePageInTransaction as evidence,
  queryJourneyEpisodeFactsInTransaction as facts,
} from "../../lib/agrelli/journey/analytics/evidence-query";
async function runFixture() {
  const f = await fixture();
  await f.publish([
    { at: at(0) },
    { at: at(1), page: "target" },
    { at: at(24) },
    { at: at(25), page: "B" },
    { at: at(48), page: "B" },
  ]);
  const run = await createJourneyRun(await f.currentQuery(), f.dependencies);
  const context = { organization_id: f.org, run, configuration: f.config };
  const tx = <T>(fn: (c: Parameters<typeof evidence>[0]) => Promise<T>) =>
    journeyStorageTransaction(f.dependencies, fn);
  return { ...f, run, context, tx };
}
it("PG episode IDs equal T03; all selections and keyset totals preserve episodes", async () => {
  const f = await runFixture();
  const expected = await f.read(f.run.run.query);
  const all = await f.tx((c) =>
    evidence(c, f.context, { selection: { kind: "all" }, limit: 100, lastKey: null }),
  );
  expect(all.items.map((i) => i.episode_id).sort()).toEqual(
    expected.windows.map((w) => w.episode_id).sort(),
  );
  expect(all.matched_total).toBe(3);
  const collected = [];
  let lastKey: (string | number | null)[] | null = null;
  do {
    const p = await f.tx((c) =>
      evidence(c, f.context, { selection: { kind: "all" }, limit: 1, lastKey }),
    );
    collected.push(...p.items);
    expect(p.matched_total).toBe(3);
    lastKey = p.next_key;
  } while (lastKey);
  expect(collected).toEqual(all.items);
  for (const segment of f.run.entry_segments) {
    const p = await f.tx((c) =>
      evidence(c, f.context, {
        selection: { kind: "entry_page", page: segment.entry_page },
        limit: 100,
        lastKey: null,
      }),
    );
    expect(p.matched_total).toBe(segment.counts.episodes_total);
  }
  const relation = f.run.relations.find((r) => r.matured_reached > 0)!;
  const reached = await f.tx((c) =>
    evidence(c, f.context, {
      selection: { kind: "relation", relation_id: relation.relation_id },
      limit: 100,
      lastKey: null,
    }),
  );
  expect(reached.matched_total).toBe(1);
  expect(reached.items[0]?.state.reach).toBe("reached");
  expect(reached.items[0]?.snapshot_ids.length).toBeLessThanOrEqual(2);
  const byState = await f.tx((c) =>
    evidence(c, f.context, {
      selection: { kind: "outcome", state: { maturity: "matured", reach: "indeterminate" } },
      limit: 100,
      lastKey: null,
    }),
  );
  expect(byState.matched_total).toBe(2);
});
it("facts preserve exact associations, stable pagination and retained original source", async () => {
  const f = await runFixture();
  const episodes = await f.tx((c) =>
    evidence(c, f.context, { selection: { kind: "all" }, limit: 100, lastKey: null }),
  );
  const episode_id = episodes.items[0]!.episode_id;
  const all = await f.tx((c) => facts(c, f.context, { episode_id, limit: 100, lastKey: null }));
  expect(all.items.filter((i) => i.kind === "association")).toHaveLength(2);
  expect(all.items.every((i) => i.kind !== "association" || i.lineage.state === "complete")).toBe(
    true,
  );
  const collected = [];
  let lastKey: (string | number | null)[] | null = null;
  do {
    const p = await f.tx((c) => facts(c, f.context, { episode_id, limit: 1, lastKey }));
    collected.push(...p.items);
    expect(p.matched_total).toBe(all.matched_total);
    lastKey = p.next_key;
  } while (lastKey);
  expect(collected).toEqual(all.items);
  await f.publish([{ at: at(2), page: "target" }]);
  expect(await f.tx((c) => facts(c, f.context, { episode_id, limit: 100, lastKey: null }))).toEqual(
    all,
  );
  await expect(
    f.tx((c) => facts(c, f.context, { episode_id: randomUUID(), limit: 100, lastKey: null })),
  ).rejects.toThrow("not_found");
  await expect(
    f.tx((c) =>
      evidence(c, f.context, {
        selection: { kind: "entry_page", page: { ...f.pages[0]!, page_id: randomUUID() } },
        limit: 10,
        lastKey: null,
      }),
    ),
  ).rejects.toThrow("not_found");
  await expect(
    f.tx((c) =>
      facts(c, f.context, {
        episode_id,
        limit: 10,
        lastKey: [1, null, randomUUID(), 0, randomUUID()],
      }),
    ),
  ).rejects.toThrow("invalid_cursor");
});

it("projects false, zero, null, withholding and campaign with exact metadata across pages", async () => {
  const f = await fixture();
  const obs = (field: string, path: string, availability: string, value?: unknown) => ({
    field,
    source_path: path,
    schema_path: path,
    availability,
    ...(value !== undefined ? { value } : {}),
  });
  const p = await f.publish(
    [{ at: at(0, 1) }, { at: at(0, 2), page: "target" }],
    randomUUID(),
    "fixture.v1",
    "visitor",
    f.binding,
    {
      device: [
        obs("device", "browser_details.device", "available", "desktop"),
        obs("os", "browser_details.os", "available"),
      ],
      signal: [obs("vpn", "vpn", "available", false), obs("bot", "bot", "null", null)],
      identity: [
        {
          ...obs("visitor_id", "identification.visitor_id", "available"),
          reference: ref("visitor"),
        },
        obs("confidence.score", "identification.confidence.score", "available", 0),
      ],
    },
  );
  // Scoped technical reference is retained without inferring a person.
  const run = await createJourneyRun(await f.currentQuery(), f.dependencies),
    context = { organization_id: f.org, run, configuration: f.config };
  const tx = <T>(fn: (c: Parameters<typeof evidence>[0]) => Promise<T>) =>
    journeyStorageTransaction(f.dependencies, fn);
  const e = await tx((c) =>
    evidence(c, context, { selection: { kind: "all" }, limit: 10, lastKey: null }),
  );
  expect(e.items[0]?.elapsed_ms).toBe(0.001);
  const episode_id = e.items[0]!.episode_id;
  const a = await tx((c) => facts(c, context, { episode_id, limit: 100, lastKey: null }));
  const observations = a.items.filter((i) => i.kind === "observation");
  expect(observations.find((i) => i.field_id === "signal.vpn")?.data).toEqual({
    availability: "available",
    value: false,
  });
  expect(observations.find((i) => i.field_id === "identity.confidence.score")?.data).toEqual({
    availability: "available",
    value: 0,
  });
  expect(observations.find((i) => i.field_id === "signal.bot")?.data).toEqual({
    availability: "null",
    value: null,
  });
  expect(observations.find((i) => i.field_id === "device.os")?.data).toEqual({
    availability: "available",
    projection: "withheld",
    reason: "restricted_value",
  });
  expect(observations.find((i) => i.field_id === "campaign.reference")?.data).toEqual({
    availability: "available",
    reference: ref("campaign"),
    key_version: "v1",
    namespace: { organization_id: f.org, connection_id: f.connection, domain: "arrival_campaign" },
    provenance: "client_declared",
  });
  for (const o of observations) {
    const assoc = a.items.find((i) => i.item_id === o.association_id);
    expect(assoc?.kind).toBe("association");
    if (assoc?.kind === "association" && assoc.lineage.state === "complete")
      expect(assoc.lineage.snapshot_id).toBe(o.snapshot_id);
  }
  const collected = [];
  let lastKey: (string | number | null)[] | null = null;
  do {
    const page = await tx((c) => facts(c, context, { episode_id, limit: 1, lastKey }));
    collected.push(...page.items);
    lastKey = page.next_key;
  } while (lastKey);
  expect(collected).toEqual(a.items);
  p.payload.extraction.adapter_version = "fixture.v2";
  p.payload.delivery_reference = ref("revision");
  await worker("select agrelli_journey.publish_source_v1($1,$2,$3,$4) result", [
    f.org,
    f.connection,
    p.payload,
    JSON.stringify(p.sources),
  ]);
  expect(await tx((c) => facts(c, context, { episode_id, limit: 100, lastKey: null }))).toEqual(a);
  const other = await fixture();
  await expect(
    tx((c) =>
      facts(
        c,
        { ...context, organization_id: other.org },
        { episode_id, limit: 10, lastKey: null },
      ),
    ),
  ).rejects.toThrow("not_found");
});
it("retained scopes and target filters govern evidence without rebuilding anchors", async () => {
  const f = await fixture();
  const obs = (value: boolean) => ({
    signal: [
      { field: "vpn", source_path: "vpn", schema_path: "vpn", availability: "available", value },
    ],
  });
  await f.publish([{ at: at(0) }], randomUUID(), "fixture.v1", "visitor", f.binding, obs(false));
  await f.publish(
    [{ at: at(1), page: "target" }],
    randomUUID(),
    "fixture.v1",
    "visitor",
    f.binding,
    obs(true),
  );
  await f.publish(
    [{ at: at(2), page: "target" }],
    randomUUID(),
    "fixture.v1",
    "visitor",
    f.binding,
    obs(false),
  );
  for (const scope of ["entry", "episode_any", "target"] as const) {
    const q = await f.currentQuery();
    q.filters = [
      {
        scope,
        correlation: "same_arrival_snapshot",
        predicates: [{ field: "signal.vpn", operator: "eq", value: false }],
      },
    ];
    const run = await createJourneyRun(q, f.dependencies),
      context = { organization_id: f.org, run, configuration: f.config };
    const e = await journeyStorageTransaction(f.dependencies, (c) =>
      evidence(c, context, { selection: { kind: "all" }, limit: 100, lastKey: null }),
    );
    expect(e.matched_total).toBe(run.totals.episodes_total);
    expect(e.items[0]?.started_at).toBe(at(0));
    expect(e.items[0]?.elapsed_ms).toBe(scope === "target" ? 7200000 : 3600000);
  }
});

it("multiple snapshot witnesses remain paired and unresolved pages keep their context", async () => {
  const f = await fixture(),
    occurrence = "shared-arrival";
  const device = (value: string) => ({
    device: [
      {
        field: "device",
        source_path: "browser_details.device",
        schema_path: "browser_details.device",
        availability: "available",
        value,
      },
    ],
  });
  await f.publish(
    [{ at: at(0), occurrence }],
    randomUUID(),
    "fixture.v1",
    "visitor",
    f.binding,
    device("desktop"),
  );
  await f.publish(
    [{ at: at(0), occurrence }],
    randomUUID(),
    "fixture.v1",
    "visitor",
    f.binding,
    device("android"),
  );
  await f.publish([{ at: at(1), page: "missing" }]);
  const run = await createJourneyRun(await f.currentQuery(), f.dependencies),
    context = { organization_id: f.org, run, configuration: f.config };
  const tx = <T>(fn: (c: Parameters<typeof evidence>[0]) => Promise<T>) =>
    journeyStorageTransaction(f.dependencies, fn);
  const e = await tx((c) =>
    evidence(c, context, { selection: { kind: "all" }, limit: 100, lastKey: null }),
  );
  expect(e.items).toHaveLength(1);
  const a = await tx((c) =>
    facts(c, context, { episode_id: e.items[0]!.episode_id, limit: 100, lastKey: null }),
  );
  const assoc = a.items.filter((i) => i.kind === "association");
  expect(assoc).toHaveLength(3);
  const anchor = assoc.filter((i) => i.arrival_id === e.items[0]!.anchor_arrival_id);
  expect(anchor).toHaveLength(2);
  expect(
    new Set(anchor.map((i) => (i.lineage.state === "complete" ? i.lineage.snapshot_id : null)))
      .size,
  ).toBe(2);
  expect(
    assoc.some(
      (i) =>
        i.context.state === "present" &&
        i.context.page_status === "unknown_page" &&
        i.context.page === null,
    ),
  ).toBe(true);
  const observations = a.items.filter((i) => i.kind === "observation");
  for (const o of observations) {
    const linked = assoc.find((i) => i.item_id === o.association_id)!;
    expect(linked.arrival_id).toBe(o.arrival_id);
    if (linked.lineage.state === "complete") {
      expect(linked.lineage.snapshot_id).toBe(o.snapshot_id);
      expect(linked.lineage.extraction_run_id).toBe(o.extraction_run_id);
      expect(linked.lineage.source_record_id).toBe(o.source_record_id);
    }
    expect(linked.context.state === "present" ? linked.context.context_revision_id : null).toBe(
      o.context_revision_id,
    );
  }
  expect(observations.filter((i) => i.field_id === "device.device").map((i) => i.data)).toEqual(
    expect.arrayContaining([
      { availability: "available", value: "desktop" },
      { availability: "available", value: "android" },
    ]),
  );
});

it("unpartitioned and undated quality is not assigned to an episode", async () => {
  const f = await fixture();
  const p = await f.publish([{ at: at(0) }]);
  const payload = structuredClone(p.payload);
  payload.delivery_reference = ref("new-delivery");
  payload.event.event_reference = ref("new-event");
  payload.artifact.body_sha256 = ref("new-event");
  payload.arrivals = [
    { ...payload.arrivals[0]!, occurrence_reference: ref("no-page-source"), occurred_at: at(1) },
  ];
  await worker("select public.agrelli_fingerprint_ingest_360_v1($1,$2,$3)", [
    f.org,
    f.connection,
    payload,
  ]);
  const noClock = structuredClone(payload);
  noClock.delivery_reference = ref("undated");
  noClock.event.event_reference = ref("undated");
  noClock.artifact.body_sha256 = ref("undated");
  noClock.arrivals = [
    {
      ...noClock.arrivals[0]!,
      occurrence_reference: ref("undated"),
      clock_quality: "indeterminate",
      occurred_at: null as unknown as string,
    },
  ];
  await worker("select public.agrelli_fingerprint_ingest_360_v1($1,$2,$3)", [
    f.org,
    f.connection,
    noClock,
  ]);
  const run = await createJourneyRun(await f.currentQuery(), f.dependencies),
    context = { organization_id: f.org, run, configuration: f.config };
  expect(run.quality.reasons.some((r) => r.reason === "missing_clock")).toBe(true);
  const e = await journeyStorageTransaction(f.dependencies, (c) =>
    evidence(c, context, { selection: { kind: "all" }, limit: 10, lastKey: null }),
  );
  const a = await journeyStorageTransaction(f.dependencies, (c) =>
    facts(c, context, { episode_id: e.items[0]!.episode_id, limit: 100, lastKey: null }),
  );
  expect(a.items.filter((i) => i.kind === "association")).toHaveLength(1);
  expect(a.items.filter((i) => i.kind === "association").every((i) => i.occurred_at !== null)).toBe(
    true,
  );
  expect(run.quality.excluded_distinct).toBeGreaterThanOrEqual(2);
});

import {
  readJourneyEvidence,
  readJourneyEpisodeFacts,
} from "../../lib/agrelli/journey/analytics/evidence-store";
import { dispatchAnalytics } from "../../lib/agrelli/journey/analytics/transport";
import { analyticsEvidencePageSchema } from "../../lib/agrelli/journey/analytics/contract";
import {
  analyticsEpisodeFactsResponseSchema,
  type AnalyticsEpisodeFactsRequest,
  type AnalyticsEpisodeFactsResponse,
} from "../../lib/agrelli/journey/analytics/investigator-contract";

it("real M/Q/S pages persist cursors, reauthorize and finish through the same PG transaction", async () => {
  const f = await runFixture();
  let authorizations = 0,
    actor: string | null = f.org;
  const traces: string[][] = [];
  const dependencies = {
    authorize: async () => {
      authorizations++;
      return actor === null ? null : { organization_id: actor };
    },
    connect: async () => {
      const client = await pool.connect(),
        trace: string[] = [];
      traces.push(trace);
      return {
        query: async (sql: string, values?: unknown[]) => {
          trace.push(sql);
          return client.query(sql, values);
        },
        release: () => {
          trace.push("release");
          client.release();
        },
      };
    },
  };
  const all = await f.tx((c) =>
    evidence(c, f.context, { selection: { kind: "all" }, limit: 100, lastKey: null }),
  );
  const request = {
    run_id: f.run.run.run_id,
    selection: { kind: "all" as const },
    limit: 1,
    cursor: null as string | null,
  };
  const first = await readJourneyEvidence(request, dependencies);
  expect(first.next_cursor).not.toBeNull();
  expect(authorizations).toBe(2);
  const secondResult = await dispatchAnalytics(
    { operation: "evidence", request: { ...request, cursor: first.next_cursor } },
    dependencies,
  );
  expect(secondResult.ok).toBe(true);
  if (!secondResult.ok) throw new Error("expected evidence");
  const second = analyticsEvidencePageSchema.parse(secondResult.value);
  expect(second.next_cursor).not.toBeNull();
  const last = await readJourneyEvidence({ ...request, cursor: second.next_cursor }, dependencies);
  expect(last.next_cursor).toBeNull();
  expect(last.cursor_expires_at).toBeNull();
  expect([first, second, last].flatMap((p) => p.items)).toEqual(all.items);
  expect([first, second, last].map((p) => p.matched_total)).toEqual([
    f.run.totals.episodes_total,
    f.run.totals.episodes_total,
    f.run.totals.episodes_total,
  ]);
  expect(authorizations).toBe(6);
  const stored = await pool.query(
    "select count(*)::int n from agrelli_journey.analytics_cursors where organization_id=$1",
    [f.org],
  );
  expect(stored.rows[0].n).toBe(2);
  const episode_id = first.items[0]!.episode_id;
  const expectedFacts = await f.tx((c) =>
    facts(c, f.context, { episode_id, limit: 100, lastKey: null }),
  );
  const collected = [];
  let cursor: string | null = null,
    calls = 0;
  do {
    const factsRequest: AnalyticsEpisodeFactsRequest = {
      run_id: f.run.run.run_id,
      episode_id,
      limit: 1,
      cursor,
    };
    const page: AnalyticsEpisodeFactsResponse =
      calls === 0
        ? await readJourneyEpisodeFacts(factsRequest, dependencies)
        : await (async () => {
            const response = await dispatchAnalytics(
              { operation: "episode_facts", request: factsRequest },
              dependencies,
            );
            expect(response.ok).toBe(true);
            if (!response.ok) throw new Error("expected facts");
            return analyticsEpisodeFactsResponseSchema.parse(response.value);
          })();
    expect(page.matched_total).toBe(expectedFacts.matched_total);
    expect(page.fact_digest).toBe(f.run.run.inputs.digest);
    expect(page.result_digest).toBe(f.run.run.result_digest);
    collected.push(...page.items);
    cursor = page.next_cursor;
    calls++;
  } while (cursor);
  expect(calls).toBeGreaterThanOrEqual(3);
  expect(collected).toEqual(expectedFacts.items);
  expect(authorizations).toBe(2 * (3 + calls));
  for (const statements of traces) {
    const trace = statements.filter((sql) => !sql.includes("set_config"));
    expect(trace[0]).toBe("begin isolation level repeatable read");
    expect(trace[1]).toBe("set local role agrelli_worker");
    expect(trace.slice(-2)).toEqual(["commit", "release"]);
    const gate = trace.findIndex((sql) => sql.includes("check_run_live_v1"));
    expect(gate).toBeGreaterThan(1);
    const cursorGates = trace.slice(gate + 1, -2);
    expect(cursorGates.length).toBeGreaterThanOrEqual(1);
    for (const sql of cursorGates) expect(sql).toContain("check_cursor_live_v1");
    expect(trace.filter((s) => s.startsWith("begin"))).toHaveLength(1);
  }
  const before = authorizations;
  expect(
    await dispatchAnalytics(
      { operation: "evidence", request: { ...request, cursor: first.next_cursor, limit: 2 } },
      dependencies,
    ),
  ).toEqual({ ok: false, code: "invalid_cursor" });
  expect(
    await dispatchAnalytics(
      {
        operation: "episode_facts",
        request: { run_id: request.run_id, episode_id, limit: 1, cursor: first.next_cursor },
      },
      dependencies,
    ),
  ).toEqual({ ok: false, code: "invalid_cursor" });
  expect(
    await dispatchAnalytics(
      { operation: "evidence", request: { ...request, cursor: "a".repeat(43) } },
      dependencies,
    ),
  ).toEqual({ ok: false, code: "invalid_cursor" });
  actor = (await fixture()).org;
  expect(
    await dispatchAnalytics(
      { operation: "evidence", request: { ...request, cursor: first.next_cursor } },
      dependencies,
    ),
  ).toEqual({ ok: false, code: "not_found" });
  actor = null;
  const connections = traces.length;
  expect(await dispatchAnalytics({ operation: "evidence", request }, dependencies)).toEqual({
    ok: false,
    code: "forbidden",
  });
  expect(traces).toHaveLength(connections);
  expect(authorizations).toBe(before + 5);
  for (const trace of traces.slice(3 + calls))
    expect(trace.slice(-2)).toEqual(["rollback", "release"]);
});

it("real final TTL gate rejects a completed last-page query after fact-set expiration", async () => {
  const f = await fixture(undefined, 2000);
  await f.publish([{ at: at(0) }]);
  const run = await createJourneyRun(await f.currentQuery(), f.dependencies);
  let queried = false,
    finalGate = false;
  const trace: string[] = [];
  const response = await dispatchAnalytics(
    {
      operation: "evidence",
      request: { run_id: run.run.run_id, selection: { kind: "all" }, limit: 100, cursor: null },
    },
    {
      authorize: async () => ({ organization_id: f.org }),
      connect: async () => {
        const client = await pool.connect();
        return {
          query: async (sql: string, values?: unknown[]) => {
            trace.push(sql);
            if (sql.includes("check_run_live_v1")) {
              finalGate = true;
              expect(queried).toBe(true);
              await client.query(
                "select pg_sleep(greatest(0,extract(epoch from ($1::timestamptz-clock_timestamp())))+0.01)",
                [run.run.expires_at],
              );
            }
            const result = await client.query(sql, values);
            if (sql.startsWith("with recursive retained_inputs")) queried = true;
            return result;
          },
          release: () => {
            trace.push("release");
            client.release();
          },
        };
      },
    },
  );
  expect(queried).toBe(true);
  expect(finalGate).toBe(true);
  expect(response).toEqual({ ok: false, code: "run_expired" });
  expect(trace.slice(-2)).toEqual(["rollback", "release"]);
  expect(trace).not.toContain("commit");
});
