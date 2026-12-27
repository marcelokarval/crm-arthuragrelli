import { describe, expect, it } from "vitest";

import type { ClockObservation } from "./contracts";
import { reconcileIdentityClocks } from "./reconciliation";

const observation = (
  source: string,
  visitor: string | null,
  occurredAt: string | null,
  quality: ClockObservation["clock_quality"],
  receivedAt = "2026-09-01T00:00:00.000Z",
): ClockObservation => ({
  source_object_id: source,
  visitor_key_hmac: visitor,
  occurred_at: occurredAt,
  clock_quality: quality,
  received_at: receivedAt,
});

describe("reconcileIdentityClocks", () => {
  it("usa LEAST/GREATEST por visitor e não troca ocorrência por received_at", () => {
    const result = reconcileIdentityClocks({
      canonical_external_identity_id: "identity-1",
      observations: [
        observation("new", "v2", "2026-08-01T00:00:00.000Z", "provider_event", "2026-08-01T00:00:01.000Z"),
        observation("late", "v1", "2025-01-01T00:00:00.000Z", "provider_event"),
        observation("last-v1", "v1", "2026-01-01T00:00:00.000Z", "source_fallback"),
      ],
    });

    expect(result.projection.master_visitor_key_hmac).toBe("v1");
    expect(result.projection.visitors).toContainEqual({
      visitor_key_hmac: "v1",
      first_seen_at: "2025-01-01T00:00:00.000Z",
      last_seen_at: "2026-01-01T00:00:00.000Z",
    });
  });

  it("desempata por qualidade, visitor key e source object ID de modo estável", () => {
    const observations = [
      observation("fallback", "v0", "2026-01-01T00:00:00.000Z", "source_fallback"),
      observation("source-b", "v2", "2026-01-01T00:00:00.000Z", "provider_first_seen"),
      observation("source-z", "v1", "2026-01-01T00:00:00.000Z", "provider_first_seen"),
      observation("source-a", "v1", "2026-01-01T00:00:00.000Z", "provider_first_seen"),
    ];
    const forward = reconcileIdentityClocks({ canonical_external_identity_id: "identity-1", observations });
    const reverse = reconcileIdentityClocks({ canonical_external_identity_id: "identity-1", observations: observations.toReversed() });

    expect(forward.projection.master_visitor_key_hmac).toBe("v1");
    expect(reverse.projection).toEqual(forward.projection);
  });

  it("ignora clocks indeterminados e contato sem fingerprint não ganha Master", () => {
    const result = reconcileIdentityClocks({
      canonical_external_identity_id: "identity-contact-only",
      observations: [
        observation("email-only", null, "2025-01-01T00:00:00.000Z", "source_fallback"),
        observation("unknown", "v1", null, "indeterminate"),
      ],
    });

    expect(result.projection.master_visitor_key_hmac).toBeNull();
    expect(result.projection.visitors).toEqual([]);
    expect(result.projection.source_rows_preserved).toBe(2);
  });

  it("incrementa revisão somente quando a projeção muda e mantém identidade canônica", () => {
    const initial = reconcileIdentityClocks({
      canonical_external_identity_id: "identity-stable",
      observations: [observation("current", "v2", "2026-08-01T00:00:00.000Z", "provider_event")],
    }).projection;
    const replay = reconcileIdentityClocks({
      canonical_external_identity_id: "identity-stable",
      observations: [observation("current", "v2", "2026-08-01T00:00:00.000Z", "provider_event")],
      current: initial,
    });
    const corrected = reconcileIdentityClocks({
      canonical_external_identity_id: "identity-stable",
      observations: [
        observation("current", "v2", "2026-08-01T00:00:00.000Z", "provider_event"),
        observation("older", "v1", "2025-01-01T00:00:00.000Z", "provider_event"),
      ],
      current: replay.projection,
    });

    expect(replay.changed).toBe(false);
    expect(replay.projection.revision).toBe(initial.revision);
    expect(corrected.changed).toBe(true);
    expect(corrected.projection.revision).toBe(initial.revision + 1);
    expect(corrected.projection.canonical_external_identity_id).toBe("identity-stable");
    expect(corrected.projection.master_visitor_key_hmac).toBe("v1");
  });
});
