// @vitest-environment node
import { describe, expect, it, vi } from "vitest";
import { randomUUID } from "node:crypto";
import {
  runFingerprint360BrowserFixture,
  type BrowserFixtureDependencies,
} from "./agrelli-fingerprint-360-browser-fixture";

const fixtureId = "10000000-0000-4000-8000-000000000001";
const orgId = "20000000-0000-4000-8000-000000000002";
const userId = "30000000-0000-4000-8000-000000000003";
const connectionId = "40000000-0000-4000-8000-000000000004";
const clock = () => new Date("2026-10-02T15:00:00.000Z");
const password = "synthetic-only-password-9382";

function dependencies(host = "127.0.0.1") {
  const queries: { sql: string; values?: unknown[] }[] = [];
  const calls: { kind: string; input?: unknown }[] = [];
  const deps: BrowserFixtureDependencies = {
    database: {
      connectionParameters: { host },
      async query(sql, values) {
        queries.push({ sql, values });
        if (sql.includes("agrelli_provider_connection_360_v1"))
          return { rows: [{ id: connectionId }] };
        if (sql.includes("agrelli_fingerprint_capture_360_v1")) {
          return { rows: [{ result: { artifact_id: randomUUID(), receipt_id: randomUUID() } }] };
        }
        if (sql.includes("agrelli_fingerprint_ingest_360_v1"))
          return { rows: [{ result: { ok: true } }] };
        return { rows: [] };
      },
    },
    authAdmin: {
      async createUser(input) {
        calls.push({ kind: "auth.createUser", input });
        return { id: userId };
      },
    },
    dataAdmin: {
      async createOrganization(input) {
        calls.push({ kind: "data.createOrganization", input });
        return { id: orgId };
      },
      async createMembership(input) {
        calls.push({ kind: "data.createMembership", input });
      },
    },
  };
  return { deps, queries, calls };
}

describe("fixture FP360 para tela autenticada", () => {
  it("usa dry-run por padrão e não invoca Admin/Auth nem pg", async () => {
    const { deps, queries, calls } = dependencies();
    const result = await runFingerprint360BrowserFixture({ argv: [], fixtureId, now: clock }, deps);

    expect(result).toEqual({
      mode: "dry_run",
      fixtureId,
      organizationSlug: `fp360-browser-${fixtureId}`,
      plannedCounts: { events: 2, arrivals: 3, providerErrors: 1 },
    });
    expect(queries).toEqual([]);
    expect(calls).toEqual([]);
    expect(JSON.stringify(result)).not.toContain(password);
  });

  it("nega apply sem o flag explícito ou fora de localhost antes de qualquer escrita", async () => {
    const local = dependencies();
    await expect(
      runFingerprint360BrowserFixture({ argv: ["--apply=false"], fixtureId, password }, local.deps),
    ).resolves.toMatchObject({ mode: "dry_run" });
    expect(local.calls).toEqual([]);
    expect(local.queries).toEqual([]);

    const remote = dependencies("db.example.invalid");
    await expect(
      runFingerprint360BrowserFixture({ argv: ["--apply"], fixtureId, password }, remote.deps),
    ).rejects.toThrow("fp360_fixture_apply_requires_explicit_localhost");
    expect(remote.calls).toEqual([]);
    expect(remote.queries).toEqual([]);
  });

  it("provisiona somente org/user agent sintéticos e ingere eventos v3/v4 via RPC de produção", async () => {
    const { deps, queries, calls } = dependencies("localhost");
    const result = await runFingerprint360BrowserFixture(
      { argv: ["--apply"], fixtureId, password, now: clock, uuid: () => fixtureId },
      deps,
    );

    expect(result).toEqual({
      mode: "applied",
      fixtureId,
      organizationSlug: `fp360-browser-${fixtureId}`,
      organizationId: orgId,
      userId,
      connectionId,
      counts: { events: 2, arrivals: 3, providerErrors: 1, pendingCoverage: 2 },
    });
    expect(calls.map((call) => call.kind)).toEqual([
      "data.createOrganization",
      "auth.createUser",
      "data.createMembership",
    ]);
    expect(calls[0]?.input).toMatchObject({ slug: `fp360-browser-${fixtureId}` });
    expect(calls[1]?.input).toMatchObject({
      email: `fp360-browser-${fixtureId}@example.invalid`,
      password,
      email_confirm: true,
      user_metadata: { full_name: `FP360 Browser Agent ${fixtureId}` },
    });
    expect(calls[2]?.input).toMatchObject({
      user_id: userId,
      organization_id: orgId,
      role: "agent",
    });

    const sql = queries.map((entry) => entry.sql).join("\n");
    expect(sql).toContain("agrelli_provider_connection_360_v1");
    expect(sql).toContain("agrelli_fingerprint_capture_360_v1");
    expect(sql).toContain("agrelli_fingerprint_ingest_360_v1");
    expect(sql).toContain("agrelli_fingerprint_refresh_360_v1");
    expect(sql).not.toMatch(/\b(insert|update|delete)\b/i);
    expect(sql).not.toMatch(/contacts|applications|leads|messages/i);
    expect(JSON.stringify(result)).not.toContain(password);
    expect(JSON.stringify(queries)).not.toContain(password);
    expect(JSON.stringify(calls)).not.toContain("synthetic_provider_error");

    const publications = queries
      .filter((entry) => entry.sql.includes("agrelli_fingerprint_ingest_360_v1"))
      .map(
        (entry) =>
          JSON.parse(String(entry.values?.[2])) as {
            arrivals: unknown[];
            extraction: {
              coverage: { disposition: string }[];
              projection: Record<
                string,
                { field: string; availability: string; value?: unknown }[]
              >;
            };
          },
      );
    expect(publications).toHaveLength(2);
    expect(publications[0]?.arrivals).toHaveLength(2);
    expect(publications[1]?.arrivals).toHaveLength(1);
    const allObservations = publications.flatMap((publication) =>
      Object.values(publication.extraction.projection).flat(),
    );
    expect(allObservations).toContainEqual(
      expect.objectContaining({ field: "browser_name", value: "chrome" }),
    );
    expect(allObservations).toContainEqual(
      expect.objectContaining({ field: "browser_name", value: "safari" }),
    );
    expect(allObservations).toContainEqual(
      expect.objectContaining({ field: "os", value: "linux" }),
    );
    expect(allObservations).toContainEqual(expect.objectContaining({ field: "os", value: "ios" }));
    expect(allObservations).toContainEqual(
      expect.objectContaining({ field: "v4.country_code", value: "BR" }),
    );
    expect(allObservations).toContainEqual(
      expect.objectContaining({ field: "suspect_score", value: 0 }),
    );
    expect(allObservations).toContainEqual(
      expect.objectContaining({ field: "events.5_minutes", value: 0 }),
    );
    expect(allObservations).toContainEqual(
      expect.objectContaining({ field: "vpn", availability: "provider_error" }),
    );
    expect(
      publications
        .flatMap((publication) => publication.extraction.coverage)
        .filter((entry) => entry.disposition === "pending"),
    ).toHaveLength(2);
  });

  it("sanitiza falhas de adapters sem refletir mensagem potencialmente sensível", async () => {
    const { deps, calls, queries } = dependencies();
    deps.authAdmin.createUser = vi.fn(async () => {
      throw new Error("private auth response");
    });
    await expect(
      runFingerprint360BrowserFixture({ argv: ["--apply"], fixtureId, password, now: clock }, deps),
    ).rejects.toThrow("fp360_fixture_auth_failed");
    expect(calls.map((call) => call.kind)).toEqual(["data.createOrganization"]);
    expect(queries).toEqual([]);
  });
});
