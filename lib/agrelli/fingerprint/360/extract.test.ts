// @vitest-environment node
import { createHmac } from "node:crypto";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { FINGERPRINT_360_CATALOG } from "./catalog";
import {
  extractFingerprint360,
  firstAvailableReference,
  firstAvailableScalar,
  resolveFingerprint360Event,
} from "./extract";
import type { CatalogField, ExtractedFingerprint360 } from "./types";

// Chave somente sintética. Fixtures não usam nenhum valor recuperado do provider.
const reference = (kind: string, value: string) =>
  createHmac("sha256", "test-only-key-360")
    .update(JSON.stringify(["tenant-test", "connection-test", kind, value]))
    .digest("hex");
const extract = (payload: unknown) => extractFingerprint360(payload, { reference });
const eventTime = 1_700_000_000_428;
const v4 = () => ({
  event_id: "synthetic-event",
  timestamp: eventTime,
  identification: {
    visitor_id: "synthetic-visitor",
    visitor_found: false,
    confidence: { score: 0 },
  },
  incognito: false,
});
const v3 = () => ({
  products: {
    identification: {
      data: {
        requestId: "synthetic-event",
        visitorId: "synthetic-visitor",
        time: "2023-11-14T22:13:20Z",
        timestamp: eventTime,
        visitorFound: false,
        confidence: { score: 0 },
        incognito: false,
      },
    },
  },
});
const obs = (
  result: ExtractedFingerprint360,
  group: "signals" | "geo" | "providerSeen",
  field: string,
) => result[group][field]?.find((o) => o.availability !== "absent");

function put(target: Record<string, unknown>, path: string, value: unknown) {
  const tokens = path.replace(/\[\]/g, ".0").split(".");
  let current: Record<string, unknown> | unknown[] = target;
  tokens.forEach((token, index) => {
    if (index === tokens.length - 1) {
      (current as Record<string, unknown>)[token] = value;
      return;
    }
    const next = /^\d+$/.test(tokens[index + 1] ?? "") ? [] : {};
    const object = current as Record<string, unknown>;
    current = (object[token] ??= next) as Record<string, unknown>;
  });
}
function syntheticValue(field: CatalogField): unknown {
  if (field.observedTypes.includes("bool")) return false;
  if (field.observedTypes.includes("dict")) return {};
  if (field.observedTypes.some((t) => ["int", "float"].includes(t))) return 0;
  const text: Partial<Record<CatalogField["policy"], string>> = {
    clock: "2023-11-14T22:13:20Z",
    sdk_platform: "web",
    version: "1.1",
    source: "device",
    device: "desktop",
    os: "linux",
    browser: "chrome",
    country_code: "BR",
    subdivision_code: "BA",
    asn_type: "isp",
    asn: "12345",
    timezone: "UTC",
    bot: "not_detected",
    confidence: "low",
    proxy_type: "residential",
    percentile_bucket: "1-5",
  };
  return text[field.policy] ?? "synthetic-private-value";
}
function freezeDeep(value: unknown): void {
  if (value && typeof value === "object") {
    Object.freeze(value);
    Object.values(value).forEach(freezeDeep);
  }
}

describe("Fingerprint 360 — extração e privacidade", () => {
  it("congela o catálogo medido 125+101 e atribui cada leaf uma só disposição", () => {
    const documented = JSON.parse(
      readFileSync(
        new URL(
          "../../../../docs/agrelli/fingerprint/catalogo-campos-360-2026-10-02.json",
          import.meta.url,
        ),
        "utf8",
      ),
    ) as { fields: { api_format: string; path: string }[] };
    expect(FINGERPRINT_360_CATALOG.map((f) => f.apiFormat + ":" + f.schemaPath).sort()).toEqual(
      documented.fields.map((f) => f.api_format + ":" + f.path).sort(),
    );
    expect(FINGERPRINT_360_CATALOG).toHaveLength(226);
    for (const api of ["v3", "v4"] as const) {
      const selected = FINGERPRINT_360_CATALOG.filter((f) => f.apiFormat === api);
      expect(selected).toHaveLength(api === "v3" ? 125 : 101);
      const payload: Record<string, unknown> = {};
      selected.forEach((field) => put(payload, field.schemaPath, syntheticValue(field)));
      const result = extract(payload);
      expect(result.coverage.entries).toHaveLength(selected.length);
      expect(result.coverage.pendingPaths).toBe(0);
      expect(result.coverage.absentCatalogPaths).toEqual([]);
      expect(result.coverage.observedPaths).toBe(
        result.coverage.projectedPaths +
          result.coverage.restrictedPaths +
          result.coverage.pendingPaths,
      );
      expect(new Set(result.coverage.entries.map((e) => e.sourcePath)).size).toBe(selected.length);
    }
  });

  it("resolve as duas representações com precisão ms e environment apenas no V4", () => {
    const modern = extract({ ...v4(), environment_id: "synthetic-provider-environment" });
    const legacy = extract(v3());
    expect(resolveFingerprint360Event(modern)).toEqual(resolveFingerprint360Event(legacy));
    expect(resolveFingerprint360Event(modern).occurredAt).toBe("2023-11-14T22:13:20.428Z");
    expect(firstAvailableReference(modern.identity, "environment_id")).toMatch(/^[a-f0-9]{64}$/);
    expect(firstAvailableScalar(modern.identity, "confidence.score")).toBe(0);
    expect(firstAvailableScalar(modern.identity, "visitor_found")).toBe(false);
  });

  it("não confunde CP event_id com request do provider nem linked_id com pessoa", () => {
    const result = extract({
      ...v4(),
      tags: { event_id: "synthetic-event" },
      linked_id: "synthetic-visitor",
    });
    expect(firstAvailableReference(result.identifierClaims, "cp_event_id")).not.toBe(
      firstAvailableReference(result.event, "id"),
    );
    expect(firstAvailableReference(result.identifierClaims, "linked_id")).not.toBe(
      firstAvailableReference(result.identity, "visitor_id"),
    );
    expect(result.identifierClaims.cp_event_id?.[0]?.trust).toBe("client_declared");
    expect(result).not.toHaveProperty("contact");
  });

  it("preserva ausência, null, false, 0, vazio e não usa truthiness nos erros", () => {
    const payload = v3();
    const result = extract({
      products: {
        ...payload.products,
        proximity: {},
        vpn: { error: false },
        proxy: { data: { result: false, mlScore: 0 } },
        velocity: { data: { events: { intervals: { "5m": 0 } } } },
      },
    });
    expect(obs(result, "signals", "vpn")?.availability).toBe("provider_error");
    expect(obs(result, "signals", "proxy")?.value).toBe(false);
    expect(obs(result, "signals", "proxy.ml_score")?.value).toBe(0);
    expect(obs(result, "signals", "proximity")?.availability).toBe("empty_object");
    expect(result.signals.emulator?.[0]?.availability).toBe("absent");
    expect(firstAvailableScalar(result.velocity, "events.5_minutes")).toBe(0);
    const nulls = extract({ ...v4(), vpn: null, user_agent: "" });
    expect(obs(nulls, "signals", "vpn")?.availability).toBe("null");
    expect(obs(nulls, "signals", "vpn")?.value).toBe(null);
    expect(nulls.device.user_agent?.[0]?.reference).toBe(reference("device:user_agent", ""));
    expect(nulls.signals.proxy?.[0]?.availability).toBe("absent");
    for (const error of [
      false,
      0,
      null,
      "",
      { code: "synthetic-error", message: "private-error-text" },
    ]) {
      const errored = extract({ products: { vpn: { error, data: { result: false } } } });
      expect(errored.signals.vpn?.[0]).toMatchObject({
        availability: "provider_error",
        value: false,
        errorPointer: "/products/vpn/error",
      });
      expect(firstAvailableScalar(errored.signals, "vpn")).toBeUndefined();
      expect(JSON.stringify(errored)).not.toContain("private-error-text");
    }
  });

  it("mantém detalhes de VPN/proxy, sinais móveis e unidades de velocity", () => {
    const result = extract({
      ...v4(),
      proxy: false,
      proxy_confidence: "low",
      proxy_ml_score: 0,
      vpn: false,
      vpn_methods: {
        auxiliary_mobile: false,
        ml_prediction: true,
        public_vpn: false,
        relay: false,
        os_mismatch: true,
        timezone_mismatch: false,
      },
      vpn_origin_country: "BR",
      vpn_origin_timezone: "America/Bahia",
      cloned_app: false,
      emulator: false,
      tampering_details: { anomaly_score: 0.5, anti_detect_browser: false },
      velocity: { distinct_ip_by_linked_id: { "1_hour": 0 } },
    });
    expect(obs(result, "signals", "vpn.methods.auxiliary_mobile")).toMatchObject({
      value: false,
      applicability: "unknown",
    });
    expect(obs(result, "signals", "cloned_app")).toMatchObject({
      value: false,
      applicability: "unknown",
    });
    expect(obs(result, "signals", "proxy.ml_score")?.value).toBe(0);
    expect(obs(result, "signals", "tampering.anomaly_score")?.value).toBe(0.5);
    expect(result.velocity["distinct_ip_by_linked_id.1_hour"]?.[0]).toMatchObject({
      value: 0,
      scope: "linked_id",
      unit: "count",
      windowSeconds: 3600,
    });
  });

  it("preserva IPv4+IPv6 e ordem de subdivisions, sem endereço/cidade/coordenadas", () => {
    const info = (address: string) => ({
      address,
      asn: "12345",
      geolocation: {
        city_name: "private-city",
        country_code: "BR",
        latitude: 12.345,
        longitude: 67.89,
        postal_code: "private-postal",
        subdivisions: [
          { iso_code: "BA", name: "private-subdivision" },
          { iso_code: "SP", name: "private-subdivision-2" },
        ],
      },
    });
    const result = extract({
      ...v4(),
      ip_address: "198.51.100.7",
      ip_info: { v4: info("198.51.100.7"), v6: info("2001:db8::7") },
    });
    expect(result.geo["v6.subdivisions[].iso_code"]?.map((o) => o.value)).toEqual(["BA", "SP"]);
    expect(result.geo["v4.subdivisions[].iso_code"]?.map((o) => o.sourcePath)).toEqual([
      "/ip_info/v4/geolocation/subdivisions/0/iso_code",
      "/ip_info/v4/geolocation/subdivisions/1/iso_code",
    ]);
    expect(result.network["v6.address"]?.[0]?.reference).toMatch(/^[a-f0-9]{64}$/);
    expect(result.coverage.pendingPaths).toBe(0);
    const publicJson = JSON.stringify(result);
    for (const secret of [
      "198.51.100.7",
      "2001:db8::7",
      "private-city",
      "private-postal",
      "private-subdivision",
      "12.345",
      "67.89",
    ])
      expect(publicJson).not.toContain(secret);
  });

  it("escopos de clocks permanecem global/subscription/provider e null explícito", () => {
    const legacy = extract({
      products: {
        identification: {
          data: {
            firstSeenAt: { global: "2023-11-14T22:13:20Z", subscription: "2023-11-15T22:13:20Z" },
            lastSeenAt: { global: null, subscription: null },
          },
        },
      },
    });
    expect(obs(legacy, "providerSeen", "first_seen_at.global")?.scope).toBe("global");
    expect(obs(legacy, "providerSeen", "first_seen_at.subscription")?.scope).toBe("subscription");
    expect(obs(legacy, "providerSeen", "last_seen_at.global")).toMatchObject({
      scope: "global",
      availability: "null",
      value: null,
    });
    const modern = extract({ ...v4(), identification: { first_seen_at: 0, last_seen_at: null } });
    expect(obs(modern, "providerSeen", "first_seen_at")).toMatchObject({
      scope: "provider",
      value: 0,
      unit: "milliseconds",
    });
    expect(obs(modern, "providerSeen", "last_seen_at")).toMatchObject({
      scope: "provider",
      availability: "null",
    });
  });

  it("schema drift e tipos inválidos ficam pendentes sem textos/chaves livres", () => {
    const result = extract({
      ...v4(),
      vpn: "private-invalid-value",
      new_provider_field: { "private-email@example.invalid": "private-drift-value" },
      browser_details: { browser_name: "private-browser-value" },
    });
    expect(result.coverage.pendingPaths).toBe(2);
    expect(result.coverage.schemaDrift).toBe(true);
    expect(obs(result, "signals", "vpn")?.availability).toBe("invalid");
    expect(result.device.browser_name?.[0]?.reference).toMatch(/^[a-f0-9]{64}$/);
    for (const secret of [
      "private-invalid-value",
      "private-email@example.invalid",
      "private-drift-value",
      "private-browser-value",
    ])
      expect(JSON.stringify(result)).not.toContain(secret);
    expect(
      result.coverage.entries.find((e) => e.reason === "unknown_path")?.rawPointerReference,
    ).toMatch(/^[a-f0-9]{64}$/);
    const spoofed = extract({
      event_id: "synthetic-event",
      "identification.visitor_id": "spoofed-visitor",
    });
    expect(firstAvailableReference(spoofed.identity, "visitor_id")).toBeUndefined();
  });

  it("não modifica input/arrays nem conserva referências mutáveis", () => {
    const payload = {
      ...v4(),
      vpn_methods: { relay: false },
      ip_info: { v4: { geolocation: { subdivisions: [{ iso_code: "BA" }] } } },
    };
    const before = JSON.stringify(payload);
    freezeDeep(payload);
    const result = extract(payload);
    const mutableObservation = result.geo["v4.subdivisions[].iso_code"]?.[0];
    if (!mutableObservation) throw new Error("synthetic_observation_missing");
    mutableObservation.value = "SP";
    expect(JSON.stringify(payload)).toBe(before);
    const cycle: Record<string, unknown> = {};
    cycle.next = cycle;
    expect(() => extract(cycle)).toThrow("fingerprint_360_payload_cycle");
    expect(() => extractFingerprint360(v4(), { reference: (_, value) => value })).toThrow(
      "fingerprint_360_reference_must_be_hmac_sha256",
    );
  });

  it("limita profundidade/quantidade e não executa getters/protótipos externos", () => {
    const custom = Object.create({ visitor_id: "private-inherited-visitor" }) as object;
    expect(extract(custom).coverage.pendingPaths).toBe(1);
    let accessed = 0;
    const accessor = { event_id: "synthetic-event" };
    Object.defineProperty(accessor, "timestamp", {
      enumerable: true,
      get: () => {
        accessed++;
        throw new Error("private-getter-message");
      },
    });
    const extracted = extract(accessor);
    expect(accessed).toBe(0);
    expect(extracted.event.timestamp?.[0]?.availability).toBe("invalid");
    const array: unknown[] = [];
    Object.defineProperty(array, "0", {
      enumerable: true,
      get: () => {
        accessed++;
        return "private-getter";
      },
    });
    expect(extract({ event_id: "synthetic-event", new_array: array }).coverage.pendingPaths).toBe(
      1,
    );
    expect(accessed).toBe(0);
    expect(() => extract(Array(10001))).toThrow("fingerprint_360_payload_too_large");
    let deep: unknown = false;
    for (let index = 0; index < 66; index++) deep = { next: deep };
    expect(() => extract(deep)).toThrow("fingerprint_360_payload_too_deep");
    expect(
      extract({
        event_id: "synthetic-event",
        ip_info: { v4: { geolocation: { subdivisions: [] } } },
      }).geo["v4.subdivisions[]"]?.[0]?.availability,
    ).toBe("empty_array");
    expect(extract({ ...v4(), vpn: {} }).signals.vpn?.[0]?.availability).toBe("invalid");
  });

  it("aliases de sinais são comuns entre formatos e conflitos não dependem da ordem", () => {
    const legacy = extract({
      products: {
        identification: { data: { incognito: false } },
        tor: { data: { result: false } },
      },
    });
    const modern = extract({ ...v4(), ip_blocklist: { tor_node: false } });
    expect(firstAvailableScalar(legacy.signals, "incognito")).toBe(false);
    expect(firstAvailableScalar(legacy.signals, "tor")).toBe(false);
    expect(firstAvailableScalar(modern.signals, "tor")).toBe(false);
    for (const products of [
      { identification: { data: { incognito: false } }, incognito: { data: { result: true } } },
      { incognito: { data: { result: true } }, identification: { data: { incognito: false } } },
    ])
      expect(firstAvailableScalar(extract({ products }).signals, "incognito")).toBeUndefined();
    const nullAlias = extract({ ...v4(), device: "desktop", browser_details: { device: null } });
    expect(firstAvailableScalar(nullAlias.device, "device")).toBe("desktop");
  });

  it("normaliza high activity para a mesma chave nos dois formatos", () => {
    const legacy = extract({
      ...v3(),
      products: { ...v3().products, highActivity: { data: { result: true } } },
    });
    const modern = extract({ ...v4(), high_activity_device: true });
    expect(firstAvailableScalar(legacy.signals, "high_activity_device")).toBe(true);
    expect(firstAvailableScalar(modern.signals, "high_activity_device")).toBe(true);
  });

  it("falha fechado no conflito de request/clock e permite evento sem visitor/horário", () => {
    const payload = v3();
    expect(() =>
      resolveFingerprint360Event(
        extract({
          products: {
            ...payload.products,
            botd: { data: { requestId: "synthetic-event", time: "2023-11-14T22:13:21Z" } },
          },
        }),
      ),
    ).toThrow("fingerprint_360_event_conflict");
    expect(() =>
      resolveFingerprint360Event(
        extract({
          products: { ...payload.products, botd: { data: { requestId: "conflicting-event" } } },
        }),
      ),
    ).toThrow("fingerprint_360_event_conflict");
    expect(
      extract({
        products: { ...payload.products, botd: { data: { requestId: "synthetic-event" } } },
      }).conflicts,
    ).toEqual([]);
    expect(() =>
      resolveFingerprint360Event(
        extract({
          products: {
            identification: {
              data: { ...payload.products.identification.data, timestamp: eventTime + 1000 },
            },
          },
        }),
      ),
    ).toThrow("fingerprint_360_event_conflict");
    expect(resolveFingerprint360Event(extract({ event_id: "synthetic-event" }))).toMatchObject({
      visitorReference: null,
      occurredAt: null,
    });
    expect(() =>
      resolveFingerprint360Event(extract({ ...v4(), timestamp: "private-invalid-clock" })),
    ).toThrow("fingerprint_360_event_clock_invalid");
    expect(() =>
      resolveFingerprint360Event(extract({ tags: { event_id: "synthetic-cp-event" } })),
    ).toThrow("fingerprint_360_event_reference_missing");
  });
});
