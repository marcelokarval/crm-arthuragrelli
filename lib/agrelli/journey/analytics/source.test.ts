import { describe, expect, it } from "vitest";
import { journeySourceSchema, readJourneySourceFacts } from "./source";
import { fingerprint360Reference } from "../../fingerprint/360/ingest";
const org = "11111111-1111-4111-8111-111111111111";
const connection = "22222222-2222-4222-8222-222222222222";
const knownAt = "2026-10-02T12:00:00.123456+00:00";
const scope = { organizationId: org, connectionId: connection, knownAt };
const empty = { contract_version: "agrelli.journey.sources.v1", organization_id: org, connection_id: connection,
  known_at: knownAt, events: [], arrivals: [] };
describe("internal source boundary", () => {
  it("preserves microseconds, parameterizes scope and rejects foreign tenant", async () => {
    let params: unknown[] = [];
    const client = { query: async (_sql: string, values: unknown[]) => { params = values; return { rows: [{ result: empty }] }; } };
    expect((await readJourneySourceFacts(client, scope)).known_at).toBe(knownAt);
    expect(params).toEqual([org, connection, knownAt]);
    await expect(readJourneySourceFacts({ query: async () => ({ rows: [{ result: { ...empty, organization_id: connection } }] }) }, scope)).rejects.toThrow("journey_source_unavailable");
  });
  it("does not expose storage errors or accept undeclared fields", async () => {
    expect(journeySourceSchema.safeParse({ ...empty, raw: "private" }).success).toBe(false);
    await expect(readJourneySourceFacts({ query: async () => { throw new Error("PRIVATE"); } }, scope)).rejects.toThrow(/^journey_source_unavailable$/);
  });
  it("route references separate connection and key namespace", () => {
    const key = { identifierKey: new Uint8Array(32).fill(4), identifierKeyVersion: "v1", encryptionKey: new Uint8Array(32).fill(5), encryptionKeyVersion: "e1" };
    const ref = fingerprint360Reference(scope, key, "arrival_route", "/same");
    expect(ref).not.toBe(fingerprint360Reference({ ...scope, connectionId: org }, key, "arrival_route", "/same"));
    expect(ref).not.toBe(fingerprint360Reference(scope, { ...key, identifierKeyVersion: "v2" }, "arrival_route", "/same"));
  });
});
