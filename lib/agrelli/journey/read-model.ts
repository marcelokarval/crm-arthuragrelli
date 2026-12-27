import { z } from "zod";

const countSchema = z.number().int().nonnegative();

export const journeyCoverageSchema = z.strictObject({
  observed: countSchema,
  unknown: countSchema,
  excluded: countSchema,
  eligible: countSchema,
});

export const journeyMetricSchema = z.strictObject({
  grain: z.enum(["occurrence", "visit_session", "visitor", "identity", "application"]),
  numerator: countSchema,
  denominator_eligible: countSchema,
  coverage: journeyCoverageSchema,
  as_of: z.iso.datetime(),
  matcher_version: z.string().min(1),
  identity_revision: z.string().min(1),
});

export const journeyNodeSchema = z.strictObject({
  id: z.string().min(1).max(96),
  kind: z.enum(["landing", "page", "video", "cta", "form", "application"]),
  label: z.string().min(1).max(100),
  predicate_version: z.string().min(1).max(64),
  position: z.strictObject({
    x: z.number().finite(),
    y: z.number().finite(),
  }),
  metric: journeyMetricSchema,
});

export const journeyEdgeSchema = z.strictObject({
  id: z.string().min(1).max(96),
  source: z.string().min(1),
  target: z.string().min(1),
  traversal_count: countSchema,
  median_seconds: z.number().nonnegative().nullable(),
  late_arrival_count: countSchema,
  reentry_count: countSchema,
});

export const journeyReadModelSchema = z
  .strictObject({
    contract_version: z.literal("agrelli.journey.read-model.v1"),
    organization_id: z.uuid(),
    funnel_version_id: z.uuid(),
    cohort: z.strictObject({
      started_at: z.iso.datetime(),
      ended_at: z.iso.datetime(),
      timezone: z.string().min(1),
      entry_rule_version: z.string().min(1),
      reentry_policy: z.enum(["first_only", "each_session", "each_application"]),
    }),
    nodes: z.array(journeyNodeSchema),
    edges: z.array(journeyEdgeSchema),
  })
  .superRefine((value, ctx) => {
    const nodeIds = new Set<string>();
    for (const [index, node] of value.nodes.entries()) {
      if (nodeIds.has(node.id)) {
        ctx.addIssue({ code: "custom", message: "duplicate node id", path: ["nodes", index, "id"] });
      }
      nodeIds.add(node.id);
    }

    const edgeIds = new Set<string>();
    for (const [index, edge] of value.edges.entries()) {
      if (edgeIds.has(edge.id)) {
        ctx.addIssue({ code: "custom", message: "duplicate edge id", path: ["edges", index, "id"] });
      }
      edgeIds.add(edge.id);
      if (!nodeIds.has(edge.source) || !nodeIds.has(edge.target)) {
        ctx.addIssue({
          code: "custom",
          message: "edge endpoint missing from nodes",
          path: ["edges", index],
        });
      }
    }
  });

export type JourneyCoverage = z.infer<typeof journeyCoverageSchema>;
export type JourneyMetric = z.infer<typeof journeyMetricSchema>;
export type JourneyNode = z.infer<typeof journeyNodeSchema>;
export type JourneyEdge = z.infer<typeof journeyEdgeSchema>;
export type JourneyReadModel = z.infer<typeof journeyReadModelSchema>;
