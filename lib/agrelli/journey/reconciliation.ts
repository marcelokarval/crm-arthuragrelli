import { z } from "zod";

import {
  clockObservationSchema,
  clockQualitySchema,
  type ClockObservation,
} from "./contracts";

const QUALITY_RANK: Readonly<Record<z.infer<typeof clockQualitySchema>, number>> = {
  provider_first_seen: 4,
  provider_event: 3,
  source_fallback: 2,
  indeterminate: 0,
};

export const visitorClockProjectionSchema = z
  .object({
    visitor_key_hmac: z.string().min(1),
    first_seen_at: z.iso.datetime(),
    last_seen_at: z.iso.datetime(),
  })
  .strict();

export const identityClockProjectionSchema = z
  .object({
    canonical_external_identity_id: z.string().min(1),
    revision: z.number().int().nonnegative(),
    master_visitor_key_hmac: z.string().min(1).nullable(),
    master_occurred_at: z.iso.datetime().nullable(),
    master_clock_quality: clockQualitySchema,
    visitors: z.array(visitorClockProjectionSchema),
    source_rows_preserved: z.number().int().nonnegative(),
  })
  .strict();

export type IdentityClockProjection = z.infer<typeof identityClockProjectionSchema>;

type EligibleObservation = ClockObservation & {
  visitor_key_hmac: string;
  occurred_at: string;
};

function isEligible(observation: ClockObservation): observation is EligibleObservation {
  return (
    observation.visitor_key_hmac !== null &&
    observation.occurred_at !== null &&
    QUALITY_RANK[observation.clock_quality] > 0
  );
}

function compareText(left: string, right: string): number {
  return left < right ? -1 : left > right ? 1 : 0;
}

function compareCandidates(left: EligibleObservation, right: EligibleObservation): number {
  const byTime = Date.parse(left.occurred_at) - Date.parse(right.occurred_at);
  if (byTime !== 0) return byTime;

  const byQuality = QUALITY_RANK[right.clock_quality] - QUALITY_RANK[left.clock_quality];
  if (byQuality !== 0) return byQuality;

  const byVisitor = compareText(left.visitor_key_hmac, right.visitor_key_hmac);
  if (byVisitor !== 0) return byVisitor;

  return compareText(left.source_object_id, right.source_object_id);
}

function sameProjection(
  current: IdentityClockProjection,
  next: Omit<IdentityClockProjection, "revision">,
): boolean {
  return (
    current.canonical_external_identity_id === next.canonical_external_identity_id &&
    current.master_visitor_key_hmac === next.master_visitor_key_hmac &&
    current.master_occurred_at === next.master_occurred_at &&
    current.master_clock_quality === next.master_clock_quality &&
    current.source_rows_preserved === next.source_rows_preserved &&
    JSON.stringify(current.visitors) === JSON.stringify(next.visitors)
  );
}

/**
 * Reconcilia clocks sem I/O e sem usar received_at como ocorrência. O menor
 * clock elegível ancora o Master; qualidade e chaves somente desempatatam.
 */
export function reconcileIdentityClocks(input: {
  canonical_external_identity_id: string;
  observations: readonly ClockObservation[];
  current?: IdentityClockProjection | null;
}): { changed: boolean; projection: IdentityClockProjection } {
  const observations = z.array(clockObservationSchema).parse(input.observations);
  const eligible = observations.filter(isEligible).sort(compareCandidates);
  const winner = eligible[0] ?? null;

  const byVisitor = new Map<string, EligibleObservation[]>();
  for (const observation of eligible) {
    const visitorObservations = byVisitor.get(observation.visitor_key_hmac) ?? [];
    visitorObservations.push(observation);
    byVisitor.set(observation.visitor_key_hmac, visitorObservations);
  }

  const visitors = [...byVisitor.entries()]
    .sort(([left], [right]) => compareText(left, right))
    .map(([visitorKey, visitorObservations]) => {
      const ordered = visitorObservations.toSorted(compareCandidates);
      const occurredTimes = visitorObservations.map((item) => Date.parse(item.occurred_at));
      return {
        visitor_key_hmac: visitorKey,
        first_seen_at: ordered[0]!.occurred_at,
        last_seen_at: new Date(Math.max(...occurredTimes)).toISOString(),
      };
    });

  const nextWithoutRevision = {
    canonical_external_identity_id: input.canonical_external_identity_id,
    master_visitor_key_hmac: winner?.visitor_key_hmac ?? null,
    master_occurred_at: winner?.occurred_at ?? null,
    master_clock_quality: winner?.clock_quality ?? "indeterminate",
    visitors,
    source_rows_preserved: observations.length,
  } satisfies Omit<IdentityClockProjection, "revision">;

  const current = input.current ? identityClockProjectionSchema.parse(input.current) : null;
  const changed = current === null || !sameProjection(current, nextWithoutRevision);
  const projection = identityClockProjectionSchema.parse({
    ...nextWithoutRevision,
    revision: current === null ? 0 : changed ? current.revision + 1 : current.revision,
  });

  return { changed, projection };
}
