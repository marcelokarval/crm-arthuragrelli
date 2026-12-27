import { journeyReadModelSchema, type JourneyReadModel } from "./read-model";

const AS_OF = "2026-09-13T18:00:00.000Z";

const metric = (
  grain: JourneyReadModel["nodes"][number]["metric"]["grain"],
  numerator: number,
  denominatorEligible: number,
  unknown: number,
): JourneyReadModel["nodes"][number]["metric"] => ({
  grain,
  numerator,
  denominator_eligible: denominatorEligible,
  coverage: {
    observed: denominatorEligible - unknown,
    unknown,
    excluded: 0,
    eligible: denominatorEligible,
  },
  as_of: AS_OF,
  matcher_version: "journey-matcher.fixture.v1",
  identity_revision: "identity.fixture.r1",
});

export const JOURNEY_READ_MODEL_FIXTURE: JourneyReadModel = journeyReadModelSchema.parse({
  contract_version: "agrelli.journey.read-model.v1",
  organization_id: "11111111-1111-4111-8111-111111111111",
  funnel_version_id: "22222222-2222-4222-8222-222222222222",
  cohort: {
    started_at: "2026-09-01T00:00:00.000Z",
    ended_at: "2026-09-13T18:00:00.000Z",
    timezone: "America/Sao_Paulo",
    entry_rule_version: "entry.fixture.v1",
    reentry_policy: "each_session",
  },
  nodes: [
    { id: "landing", kind: "landing", label: "Landing page", predicate_version: "predicate.fixture.v1", position: { x: 0, y: 40 }, metric: metric("visit_session", 120, 128, 8) },
    { id: "video", kind: "video", label: "Vídeo iniciado", predicate_version: "predicate.fixture.v1", position: { x: 280, y: 40 }, metric: metric("visit_session", 86, 120, 6) },
    { id: "cta", kind: "cta", label: "CTA acessado", predicate_version: "predicate.fixture.v1", position: { x: 560, y: 40 }, metric: metric("visit_session", 48, 86, 4) },
    { id: "form", kind: "form", label: "Formulário aberto", predicate_version: "predicate.fixture.v1", position: { x: 840, y: 40 }, metric: metric("visit_session", 41, 48, 2) },
    { id: "application", kind: "application", label: "Application confirmada", predicate_version: "predicate.fixture.v1", position: { x: 1120, y: 40 }, metric: metric("application", 27, 41, 0) },
  ],
  edges: [
    { id: "landing-video", source: "landing", target: "video", traversal_count: 86, median_seconds: 18, late_arrival_count: 2, reentry_count: 5 },
    { id: "video-cta", source: "video", target: "cta", traversal_count: 48, median_seconds: 412, late_arrival_count: 1, reentry_count: 3 },
    { id: "cta-form", source: "cta", target: "form", traversal_count: 41, median_seconds: 9, late_arrival_count: 0, reentry_count: 1 },
    { id: "form-application", source: "form", target: "application", traversal_count: 27, median_seconds: 284, late_arrival_count: 1, reentry_count: 2 },
  ],
});
