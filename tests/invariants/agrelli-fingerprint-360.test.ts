import { randomUUID } from "node:crypto";
import pg from "pg";
import { refreshFingerprint360Projections } from "../../lib/agrelli/fingerprint/360/postgres";
import { beforeAll, afterAll, expect, it } from "vitest";
if (!process.env.TEST_DB_CONTAINER) throw new Error("use pnpm test:db");
const pool = new pg.Pool({
  connectionString: `postgresql://postgres:postgres@127.0.0.1:${process.env.TEST_DB_PORT}/postgres`,
});
const org = randomUUID();
const other = randomUUID();
const user = randomUUID();
let connection: string;
let otherConnection: string;
const reference = (s: string) => s.repeat(64);
const fixture = (event = "a", delivery = "a") => ({
  contract_version: "fingerprint.ingest.360.v1",
  identifier_key_version: "v1",
  delivery_reference: reference(delivery),
  artifact: {
    ciphertext: Buffer.from("ciphertext").toString("base64"),
    iv: Buffer.alloc(12).toString("base64"),
    auth_tag: Buffer.alloc(16).toString("base64"),
    key_version: "fixture",
    body_sha256: reference(event),
    byte_length: 10,
    body_fidelity: "semantic_json",
    api_format: "v4",
  },
  event: {
    event_reference: reference(event),
    visitor_reference: reference("b"),
    occurred_at: "2026-10-02T10:00:00Z",
  },
  extraction: {
    adapter_version: "fixture.v1",
    schema_version: "v4",
    coverage: [
      { path: "vpn", disposition: "projected" },
      { path: "future", disposition: "pending" },
    ],
    projection: {
      signal: [
        {
          field: "vpn",
          source_path: "/vpn",
          schema_path: "vpn",
          availability: "available",
          value: false,
        },
      ],
      velocity: [
        {
          field: "events.1_hour",
          schema_path: "velocity.events.1_hour",
          source_path: "/velocity/events/1_hour",
          availability: "available",
          value: 0,
          scope: "visitor",
          unit: "count",
          window_seconds: 3600,
        },
      ],
    },
  },
  arrivals: [] as unknown[],
});
async function as(role: string, sql: string, values: unknown[] = [], uid?: string) {
  const c = await pool.connect();
  try {
    await c.query("begin");
    await c.query(`set local role ${role}`);
    if (uid)
      await c.query("select set_config('request.jwt.claims',$1,true)", [
        JSON.stringify({ sub: uid }),
      ]);
    const r = await c.query(sql, values);
    await c.query("commit");
    return r;
  } catch (e) {
    await c.query("rollback");
    throw e;
  } finally {
    c.release();
  }
}
const ingest = (p: unknown = fixture(), tenant = org, conn = connection) =>
  as("agrelli_worker", "select public.agrelli_fingerprint_ingest_360_v1($1,$2,$3) r", [
    tenant,
    conn,
    JSON.stringify(p),
  ]);
// O filtro usa o recebimento pelo PostgreSQL; occurred_at é a data histórica do provider.
let receivedAt: number;
const read = (grain = "fingerprint_event", tenant = org, filters: unknown[] = [], limit = 25) =>
  as(
    "authenticated",
    "select public.agrelli_fingerprint_explorer_360_v1($1,$2) r",
    [
      tenant,
      JSON.stringify({
        grain,
        from: new Date(receivedAt - 3600_000).toISOString(),
        to: new Date(receivedAt + 3600_000).toISOString(),
        time_basis: "received",
        filters,
        limit,
      }),
    ],
    user,
  );
beforeAll(async () => {
  receivedAt = (await pool.query("select clock_timestamp() as ts")).rows[0].ts.getTime();
  for (const id of [org, other])
    await pool.query(
      "insert into organizations(id,slug,legal_name,display_name) values($1,$2,'Synthetic','Synthetic')",
      [id, `fp360-${id}`],
    );
  await pool.query("insert into auth.users(id) values($1)", [user]);
  await pool.query(
    "insert into public.user_organizations(user_id,organization_id,role) values($1,$2,'admin')",
    [user, org],
  );
  connection = (
    await as(
      "agrelli_worker",
      "select public.agrelli_provider_connection_360_v1($1,$2,$3,'us') id",
      [org, reference("c"), reference("d")],
    )
  ).rows[0].id;
  otherConnection = (
    await as(
      "agrelli_worker",
      "select public.agrelli_provider_connection_360_v1($1,$2,$3,'us') id",
      [other, reference("c"), reference("d")],
    )
  ).rows[0].id;
});
afterAll(async () => {
  await pool.end();
});
it("replay concorrente conserva evento/run e recibos separados; não inventa chegada", async () => {
  const replies = await Promise.all([ingest(), ingest(), ingest()]);
  expect(new Set(replies.map((r) => r.rows[0].r.event_id)).size).toBe(1);
  expect(replies.filter((r) => !r.rows[0].r.duplicate)).toHaveLength(1);
  expect(
    (
      await pool.query(
        "select count(*)::int n from agrelli_source.ingestion_receipts where organization_id=$1",
        [org],
      )
    ).rows[0].n,
  ).toBe(3);
  expect((await read("arrival")).rows[0].r.metrics.total).toBe(0);
});
it("membership e privilégios isolam origem cifrada, worker e tenants", async () => {
  await expect(read("fingerprint_event", other)).rejects.toMatchObject({ code: "42501" });
  await expect(ingest(fixture(), org, otherConnection)).rejects.toMatchObject({ code: "42501" });
  await expect(
    as("authenticated", "select public.agrelli_fingerprint_ingest_360_v1($1,$2,$3)", [
      org,
      connection,
      fixture(),
    ]),
  ).rejects.toMatchObject({ code: "42501" });
  await expect(
    as("authenticated", "select * from agrelli_source.payload_artifacts"),
  ).rejects.toMatchObject({ code: "42501" });
  await expect(
    as("anon", "select public.agrelli_fingerprint_explorer_360_v1($1,$2)", [org, {}]),
  ).rejects.toMatchObject({ code: "42501" });
});
it("filtros no grão correto distinguem false/zero e cobertura sem fanout", async () => {
  const result = (
    await read(
      "fingerprint_event",
      org,
      [{ dimension: "signal", field: "vpn", operator: "eq", value: false }],
      1,
    )
  ).rows[0].r;
  expect(result.metrics.total).toBe(1);
  expect(result.coverage.pending_paths).toBe(1);
  expect(result.items[0].dimensions.signal[0].value).toBe(false);
  expect(result.items[0].dimensions.velocity[0].value).toBe(0);
  expect(JSON.stringify(result)).not.toContain("ciphertext");
  await expect(
    read("fingerprint_event", org, [
      { dimension: "signal", field: "unknown", operator: "eq", value: true },
    ]),
  ).rejects.toMatchObject({ code: "22023" });
});
it("captura commitada sobrevive parsing falho e replay recupera somente cifrado", async () => {
  const p = fixture("e", "e");
  const captured = (
    await as("agrelli_worker", "select public.agrelli_fingerprint_capture_360_v1($1,$2,$3) r", [
      org,
      connection,
      p,
    ])
  ).rows[0].r;
  await expect(
    ingest({ ...p, receipt_id: captured.receipt_id, extraction: {} }),
  ).rejects.toMatchObject({ code: "22023" });
  await as(
    "agrelli_worker",
    "select public.agrelli_fingerprint_reject_360_v1($1,$2,$3,'parse_failed')",
    [org, connection, captured.receipt_id],
  );
  const replay = (
    await as("agrelli_worker", "select public.agrelli_fingerprint_replay_360_v1($1,$2,$3) r", [
      org,
      connection,
      captured.artifact_id,
    ])
  ).rows[0].r;
  expect(replay.artifact_id).toBe(captured.artifact_id);
  expect(replay.receipt_id).not.toBe(captured.receipt_id);
  expect(
    (
      await pool.query("select status from agrelli_source.ingestion_receipts where id=$1", [
        captured.receipt_id,
      ])
    ).rows[0].status,
  ).toBe("rejected");
});
it("chegada demonstrada preserva evidência N:M sem aumentar denominador", async () => {
  const p = fixture("f", "f");
  p.arrivals = [
    {
      occurrence_reference: reference("f"),
      occurred_at: null,
      clock_quality: "indeterminate",
      basis: "explicit_occurrence",
      page_path: "/aplicacao-vsl-v2",
      attribution: { source: "meta", medium: "paid_social" },
    },
  ];
  await ingest(p);
  await ingest(p);
  const result = (await read("arrival")).rows[0].r;
  expect(result.metrics.total).toBe(1);
  expect(result.metrics.unknown_time).toBe(1);
  expect(result.items[0].page_path).toBe("/aplicacao-vsl-v2");
  const refreshClient = await pool.connect();
  try {
    await refreshFingerprint360Projections(refreshClient);
  } finally {
    refreshClient.release();
  }
  expect(
    (
      await pool.query(
        "select count(*)::int n from agrelli_analytics.arrival_360_mv where organization_id=$1",
        [org],
      )
    ).rows[0].n,
  ).toBe(1);
});
it("evento sem visitor/relógio é preservado sem identidade fictícia", async () => {
  const p = fixture("1", "1");
  const unknown = { ...p, event: { ...p.event, visitor_reference: null, occurred_at: null } };
  await ingest(unknown);
  const result = (await read()).rows[0].r;
  expect(result.metrics.without_identity).toBe(1);
  expect(result.metrics.unknown_time).toBe(1);
  expect(
    (await pool.query("select count(*)::int n from contacts where organization_id=$1", [org]))
      .rows[0].n,
  ).toBe(0);
});
it("valores privados e conflito de delivery falham antes de publicar", async () => {
  const p = fixture("2", "2");
  p.extraction.projection.signal[0] = {
    ...p.extraction.projection.signal[0],
    value: "private",
  } as never;
  await expect(ingest(p)).rejects.toMatchObject({ code: "22023" });
  await expect(ingest({ ...fixture("3", "a") })).rejects.toMatchObject({ code: "23505" });
});
it("duas ocorrências explícitas reutilizam um snapshot sem multiplicar evento", async () => {
  const p = fixture("4", "4");
  p.arrivals = [
    {
      occurrence_reference: reference("4"),
      occurred_at: null,
      clock_quality: "indeterminate",
      basis: "explicit_occurrence",
    },
  ];
  const first = (await ingest(p)).rows[0].r;
  const second = (
    await ingest({
      ...p,
      delivery_reference: reference("5"),
      arrivals: [
        {
          occurrence_reference: reference("5"),
          occurred_at: null,
          clock_quality: "indeterminate",
          basis: "explicit_occurrence",
        },
      ],
    })
  ).rows[0].r;
  expect(second.event_id).toBe(first.event_id);
  expect(second.snapshot_id).toBe(first.snapshot_id);
  expect(second.duplicate).toBe(true);
  expect(
    (
      await pool.query(
        "select count(*)::int n from agrelli_journey.arrival_evidence where organization_id=$1 and event_id=$2",
        [org, first.event_id],
      )
    ).rows[0].n,
  ).toBe(2);
});
it("evidência posterior preenche identidade/relógio desconhecidos sem apagar origem inicial", async () => {
  const p = fixture("6", "6");
  const first = (
    await ingest({ ...p, event: { ...p.event, visitor_reference: null, occurred_at: null } })
  ).rows[0].r;
  const next = {
    ...p,
    delivery_reference: reference("7"),
    artifact: { ...p.artifact, body_sha256: reference("7") },
  };
  const second = (await ingest(next)).rows[0].r;
  expect(second.event_id).toBe(first.event_id);
  const event = (
    await pool.query(
      "select visitor_reference,occurred_at from agrelli_identity.fingerprint_events where organization_id=$1 and id=$2",
      [org, first.event_id],
    )
  ).rows[0];
  expect(event.visitor_reference).toBe(reference("b"));
  expect(event.occurred_at).not.toBeNull();
  const origin = (
    await pool.query(
      "select occurred_at from agrelli_source.source_records where organization_id=$1 and id=$2",
      [org, first.source_record_id],
    )
  ).rows[0];
  expect(origin.occurred_at).toBeNull();
});
it("refresh recusa READ COMMITTED sem publicar outra geração", async () => {
  const before = (
    await pool.query(
      "select count(*)::int n from agrelli_analytics.projection_runs where organization_id=$1",
      [org],
    )
  ).rows[0].n;
  await expect(
    as("agrelli_worker", "select public.agrelli_fingerprint_refresh_360_v1()"),
  ).rejects.toMatchObject({
    code: "25001",
    message: "fingerprint_refresh_requires_snapshot_isolation",
  });
  expect(
    (
      await pool.query(
        "select count(*)::int n from agrelli_analytics.projection_runs where organization_id=$1",
        [org],
      )
    ).rows[0].n,
  ).toBe(before);
});
it("duas MVs e watermark ignoram ingestão posterior ao snapshot; refresh seguinte a publica", async () => {
  const c = await pool.connect();
  try {
    await c.query("begin isolation level repeatable read");
    // O primeiro SELECT fixa o snapshot ANTES da segunda conexão publicar evento e chegada.
    const before = (
      await c.query(
        "select (select count(*)::int from agrelli_analytics.events_360 where organization_id=$1) events,(select count(*)::int from agrelli_analytics.arrivals_360 where organization_id=$1) arrivals,(select max(received_at)::text from agrelli_source.ingestion_receipts where organization_id=$1) watermark",
        [org],
      )
    ).rows[0];
    const p = fixture("8", "8");
    p.arrivals = [
      {
        occurrence_reference: reference("8"),
        occurred_at: null,
        clock_quality: "indeterminate",
        basis: "explicit_occurrence",
      },
    ];
    await ingest(p);
    await c.query("set local role agrelli_worker");
    await c.query("select public.agrelli_fingerprint_refresh_360_v1()");
    await c.query("commit");
    const generation = (
      await pool.query(
        "select event_rows::int,arrival_rows::int,source_watermark::text watermark from agrelli_analytics.projection_runs where organization_id=$1 order by published_at desc,id desc limit 1",
        [org],
      )
    ).rows[0];
    expect(generation).toEqual({
      event_rows: before.events,
      arrival_rows: before.arrivals,
      watermark: before.watermark,
    });
    expect(
      (
        await pool.query(
          "select coalesce(sum(event_rows),0)::int events from agrelli_analytics.fingerprint_event_360_mv where organization_id=$1",
          [org],
        )
      ).rows[0].events,
    ).toBe(before.events);
    expect(
      (
        await pool.query(
          "select coalesce(sum(arrival_rows),0)::int arrivals from agrelli_analytics.arrival_360_mv where organization_id=$1",
          [org],
        )
      ).rows[0].arrivals,
    ).toBe(before.arrivals);
    // Novo snapshot incorpora a publicação concorrente na geração seguinte.
    await refreshFingerprint360Projections(c);
    const after = (
      await pool.query(
        "select event_rows::int,arrival_rows::int,source_watermark::text watermark from agrelli_analytics.projection_runs where organization_id=$1 order by published_at desc,id desc limit 1",
        [org],
      )
    ).rows[0];
    expect(after.event_rows).toBe(before.events + 1);
    expect(after.arrival_rows).toBe(before.arrivals + 1);
    expect(after.watermark).toBe(
      (
        await pool.query(
          "select max(received_at)::text watermark from agrelli_source.ingestion_receipts where organization_id=$1",
          [org],
        )
      ).rows[0].watermark,
    );
    expect(after.watermark).not.toBe(before.watermark);
  } catch (error) {
    await c.query("rollback");
    throw error;
  } finally {
    c.release();
  }
});
