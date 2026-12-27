import { createHash } from "node:crypto";
import type { Fingerprint360IngressInput } from "../../lib/agrelli/fingerprint/360/ingest";

/** Pure synthetic source generator. No DB, retained rows, environment or random clock. */
export const PERFORMANCE_FIXTURE_VERSION = "journey.performance.fixture.v1";
export const PERFORMANCE_PAGES = {
  A: "/aplicacao-vsl-v2",
  B: "/aplicacao-vsl-v3",
  target: "/aplicacao-form-v2",
} as const;
export type PerformancePage = keyof typeof PERFORMANCE_PAGES;
export interface PerformanceOptions {
  seed: string;
  arrivals: number;
  identities: number;
  distribution: "uniform" | "skew" | "long_chain";
  /** Every Nth source event has an additional extraction revision; zero disables. */
  revisionEvery: number;
  /** Every Nth source event repeats the first delivery exactly; zero disables. */
  replayEvery: number;
}
export interface PerformanceArrival {
  occurrenceId: string;
  occurredAt: string;
  page: PerformancePage;
}
export interface PerformanceDelivery {
  event: string;
  identity: number;
  revision: number;
  replay: boolean;
  deliveryId: string;
  body: string;
  arrivals: PerformanceArrival[];
}
const reference = (s: string) => createHash("sha256").update(s).digest("hex");
const base = Date.parse("2025-01-01T00:00:00Z");
const chainBase = Date.parse("2000-01-01T00:00:00Z");
const hour = 3_600_000;
const path: PerformancePage[] = ["A", "B", "A", "target"];
function validate(options: PerformanceOptions) {
  if (!options.seed || options.seed.length > 80 || !/^[a-zA-Z0-9_.-]+$/.test(options.seed))
    throw new Error("invalid_seed");
  for (const n of [options.arrivals, options.identities, options.revisionEvery, options.replayEvery])
    if (!Number.isSafeInteger(n) || n < 0) throw new Error("invalid_cardinality");
  if (options.arrivals < 1 || options.arrivals > 250_000 || options.identities < 1 || options.identities > options.arrivals)
    throw new Error("invalid_cardinality");
  if (!["uniform", "skew", "long_chain"].includes(options.distribution)) throw new Error("invalid_distribution");
  // A 10k chain already spans >20 years at 18h. Do not fabricate future arrivals.
  if (options.distribution === "long_chain" && (options.identities !== 1 || options.arrivals > 10_000))
    throw new Error("long_chain_bounds");
  if (options.distribution === "skew" && options.identities < 2) throw new Error("skew_needs_two_identities");
}

/** Counts by identity are declared before grouping into <=4 arrivals/event.
 * Skew allocates exactly floor(N/2) arrivals to the first ceil(1% identities).
 * Memory is O(identities), never O(all deliveries/snapshots). */
export function performanceIdentityCounts(options: PerformanceOptions): number[] {
  validate(options);
  const counts = Array<number>(options.identities).fill(0);
  const distribute = (n: number, start: number, size: number) => {
    for (let i = 0; i < size; i++) counts[start + i] = Math.floor(n / size) + (i < n % size ? 1 : 0);
  };
  if (options.distribution === "skew") {
    const hot = Math.min(options.identities - 1, Math.max(1, Math.ceil(options.identities / 100)));
    const half = Math.floor(options.arrivals / 2);
    distribute(half, 0, hot);
    distribute(options.arrivals - half, hot, options.identities - hot);
  } else distribute(options.arrivals, 0, options.identities);
  return counts;
}

export function* performanceDeliveries(options: PerformanceOptions): Generator<PerformanceDelivery> {
  const counts = performanceIdentityCounts(options);
  let eventOrdinal = 0;
  for (let identity = 0; identity < counts.length; identity++) {
    const groupSize = options.distribution === "long_chain" ? 1 : 4;
    for (let offset = 0; offset < counts[identity]!; offset += groupSize) {
      const event = `t07-${options.seed}-${identity}-${offset}`;
      const arrivals = Array.from({ length: Math.min(groupSize, counts[identity]! - offset) }, (_, i) => {
        const position = offset + i;
        const milliseconds = options.distribution === "long_chain"
          ? chainBase + position * 18 * hour
          : base + Math.floor(position / 4) * 60_000 + position % 4;
        return {
          occurrenceId: `${event}-${i}`,
          occurredAt: new Date(milliseconds).toISOString(),
          page: options.distribution === "long_chain" ? (position % 2 ? "B" : "A") as PerformancePage : path[position % 4]!,
        };
      });
      eventOrdinal++;
      const make = (revision: number): PerformanceDelivery => ({
        event, identity, revision, replay: false,
        deliveryId: `${event}-r${revision}`,
        // Five eligible FP fields plus contextual campaign = six investigator fields.
        // visitor_id/event_id/timestamp remain separate source identity/clock fields.
        body: JSON.stringify({
          event_id: event,
          timestamp: Date.parse(arrivals[0]!.occurredAt),
          identification: { visitor_id: `t07-${options.seed}-visitor-${identity}`, confidence: { score: revision ? 0.9 : 0.8 } },
          browser_details: { device: identity % 10 ? "desktop" : "iphone", os: identity % 10 ? "linux" : "ios" },
          bot: "good", vpn: identity % 2 === 0,
        }),
        arrivals,
      });
      const first = make(0);
      yield first;
      if (options.replayEvery && eventOrdinal % options.replayEvery === 0) yield { ...make(0), replay: true };
      if (options.revisionEvery && eventOrdinal % options.revisionEvery === 0) yield make(1);
    }
  }
}

/** Adapter input for the real receive/encrypt/extract/publish pipeline.
 * Keys and scope are caller-owned synthetic harness fixtures, never loaded here. */
export function performanceIngressInput(
  delivery: PerformanceDelivery,
  scope: Pick<Fingerprint360IngressInput, "organizationId" | "connectionId" | "encryptionKey" | "encryptionKeyVersion" | "identifierKey" | "identifierKeyVersion">,
  bindingId: string,
): Fingerprint360IngressInput {
  return {
    ...scope, body: Buffer.from(delivery.body), apiFormat: "v4", deliveryId: delivery.deliveryId,
    adapterVersion: `t07.actual-extractor.r${delivery.revision}`,
    arrivals: delivery.arrivals.map(a => ({
      occurrenceId: a.occurrenceId, occurredAt: a.occurredAt, evidenceKind: "cp_explicit_arrival",
      pagePath: PERFORMANCE_PAGES[a.page], pageSource: { bindingId, route: PERFORMANCE_PAGES[a.page] },
      attribution: { source: "meta", medium: "paid", campaignId: `t07-campaign-${delivery.identity % 8}` },
    })),
  };
}

/** Expected input counts, not a claim about committed or retained DB cardinality. */
export function performanceManifest(options: PerformanceOptions) {
  const counts = performanceIdentityCounts(options);
  const size = options.distribution === "long_chain" ? 1 : 4;
  const events = counts.reduce((n, c) => n + Math.ceil(c / size), 0);
  const revisions = options.revisionEvery ? Math.floor(events / options.revisionEvery) : 0;
  const replays = options.replayEvery ? Math.floor(events / options.replayEvery) : 0;
  return {
    version: PERFORMANCE_FIXTURE_VERSION, options: { ...options },
    definition_digest: reference(JSON.stringify([PERFORMANCE_FIXTURE_VERSION, options.seed, options.arrivals,
      options.identities, options.distribution, options.revisionEvery, options.replayEvery])),
    distinct_arrivals: options.arrivals, distinct_source_events: events,
    intended_snapshots: events + revisions, deliveries: events + revisions + replays,
    extra_revisions: revisions, exact_delivery_replays: replays,
    represented_identities: counts.filter(n => n > 0).length,
    largest_partition_arrivals: counts.reduce((maximum, count) => Math.max(maximum, count), 0),
    investigator_fields_per_snapshot: 5,
    contextual_campaign_fields_per_arrival_revision: 1,
    source_identity_fields_additional: true,
    ciphertext_and_database_ids_deterministic: false,
  };
}

/** Legal <=366-day cohort; long chains still require their complete analytic prefix. */
export function performanceCohort(options: PerformanceOptions) {
  validate(options);
  if (options.distribution !== "long_chain") return { from: "2025-01-01T00:00:00.000Z", to: "2026-01-01T00:00:00.000Z", timezone: "UTC" };
  const to = chainBase + (options.arrivals - 1) * 18 * hour + 24 * hour;
  return { from: new Date(Math.max(chainBase, to - 366 * 24 * hour)).toISOString(), to: new Date(to).toISOString(), timezone: "UTC" };
}

export interface PerformanceSample {
  elapsed_ms: number;
  status: "ok" | "timeout" | "error";
}
/** A timeout is censored data, not a missing row or a successful latency. */
export function performanceSummary(samples: readonly PerformanceSample[]) {
  if (!samples.length || samples.some(s => !Number.isFinite(s.elapsed_ms) || s.elapsed_ms < 0 || !["ok", "timeout", "error"].includes(s.status)))
    throw new Error("invalid_samples");
  const successful = samples.filter(s => s.status === "ok").map(s => s.elapsed_ms).sort((a, b) => a - b);
  return {
    attempts: samples.length, successes: successful.length,
    timeouts: samples.filter(s => s.status === "timeout").length,
    errors: samples.filter(s => s.status === "error").length,
    success_only_p95_ms: successful.length ? successful[Math.ceil(successful.length * 0.95) - 1]! : null,
    acceptance_p95_ms: successful.length === samples.length ? successful[Math.ceil(successful.length * 0.95) - 1]! : null,
    eligible_for_latency_acceptance: successful.length === samples.length,
  };
}

/** Pilot control, not a performance gate. First failure or >2s stops escalation. */
export function nextPerformancePilot(currentArrivals: number, samples: readonly PerformanceSample[]) {
  if (![100, 500, 1000].includes(currentArrivals)) throw new Error("invalid_pilot_size");
  const summary = performanceSummary(samples);
  if (!summary.eligible_for_latency_acceptance || samples.some(s => s.elapsed_ms > 2000)) return null;
  return currentArrivals === 100 ? 500 : currentArrivals === 500 ? 1000 : null;
}

/** Independent reference for ordered, resolved synthetic observations only.
 * It does not claim to model missing identity/clock/catalog or arbitrary filters. */
export function referencePerformanceEpisodes(deliveries: Iterable<PerformanceDelivery>, windowMs = 86_400_000) {
  if (!Number.isSafeInteger(windowMs) || windowMs <= 0) throw new Error("invalid_window");
  const seen = new Set<string>();
  const partitions = new Map<number, PerformanceArrival[]>();
  for (const d of deliveries) for (const a of d.arrivals) {
    if (seen.has(a.occurrenceId)) continue;
    seen.add(a.occurrenceId);
    const rows = partitions.get(d.identity) ?? [];
    rows.push(a); partitions.set(d.identity, rows);
  }
  const result: { identity: number; anchor: string; started_at: string; reached: boolean; members: number }[] = [];
  for (const [identity, rows] of partitions) {
    rows.sort((a, b) => Date.parse(a.occurredAt) - Date.parse(b.occurredAt));
    let active: typeof result[number] | undefined;
    let deadline = -Infinity;
    for (const row of rows) {
      const time = Date.parse(row.occurredAt);
      if (time >= deadline) active = undefined;
      if (!active && row.page !== "target") {
        active = { identity, anchor: row.occurrenceId, started_at: row.occurredAt, reached: false, members: 0 };
        deadline = time + windowMs; result.push(active);
      }
      if (active) {
        active.members++;
        if (row.page === "target" && time > Date.parse(active.started_at)) active.reached = true;
      }
    }
  }
  return result;
}
