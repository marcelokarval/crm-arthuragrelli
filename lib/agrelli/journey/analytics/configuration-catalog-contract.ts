import { z } from "zod";

export const configurationCatalogRequestSchema = z.strictObject({
  limit: z.number().int().min(1).max(50),
  after: z.uuid().nullable(),
});
export const configurationCatalogResponseSchema = z.strictObject({
  items: z
    .array(
      z.strictObject({
        funnel_version_id: z.uuid(),
        connection_id: z.uuid(),
        configuration_version: z.string().min(1),
        entry_labels: z.array(z.string().min(1).max(160)).min(1).max(64),
        target_labels: z.array(z.string().min(1).max(160)).min(1).max(64),
      }),
    )
    .max(50),
  next_after: z.uuid().nullable(),
});
export type ConfigurationCatalogRequest = z.infer<typeof configurationCatalogRequestSchema>;
export type ConfigurationCatalogResponse = z.infer<typeof configurationCatalogResponseSchema>;
