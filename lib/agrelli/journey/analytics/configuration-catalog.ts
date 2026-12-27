import { loadJourneyConfiguration } from "./configuration";
import { analyticsPageKey } from "./contract";
import { journeyStorageTransaction, type JourneyStorageDependencies } from "./run-store";

import {
  configurationCatalogRequestSchema,
  configurationCatalogResponseSchema,
  type ConfigurationCatalogResponse,
} from "./configuration-catalog-contract";
export {
  configurationCatalogRequestSchema,
  configurationCatalogResponseSchema,
  type ConfigurationCatalogRequest,
  type ConfigurationCatalogResponse,
} from "./configuration-catalog-contract";

/** Discovery is not authority: selection must load the configuration again. */
export async function listJourneyConfigurations(
  input: unknown,
  dependencies: JourneyStorageDependencies,
): Promise<ConfigurationCatalogResponse> {
  const request = configurationCatalogRequestSchema.safeParse(input);
  if (!request.success) throw new Error("invalid_query");
  const after = request.data.after?.toLowerCase() ?? null;
  return journeyStorageTransaction(dependencies, async (client, org) => {
    const result = await client.query(
      "select agrelli_journey.list_configurations_v1($1::uuid,$2::integer,$3::uuid) result",
      [org, request.data.limit, after],
    );
    const parsed = configurationCatalogResponseSchema.safeParse(result.rows[0]?.result);
    if (!parsed.success || result.rows.length !== 1) throw new Error("unavailable");
    const page = parsed.data;
    if (page.items.length > request.data.limit) throw new Error("unavailable");
    let previous = after;
    for (const item of page.items) {
      const id = item.funnel_version_id.toLowerCase();
      if (previous !== null && id <= previous) throw new Error("unavailable");
      const config = await loadJourneyConfiguration(client, org, id);
      const labels = (pages: typeof config.entry_pages) =>
        pages.map(
          (page) => config.labels.find((label) => label.page === analyticsPageKey(page))!.label,
        );
      if (
        item.connection_id !== config.connection_id ||
        item.configuration_version !== config.configuration_version ||
        JSON.stringify(item.entry_labels) !== JSON.stringify(labels(config.entry_pages)) ||
        JSON.stringify(item.target_labels) !== JSON.stringify(labels(config.target_pages))
      )
        throw new Error("unavailable");
      previous = id;
    }
    if (
      page.next_after !== null &&
      (page.items.length !== request.data.limit || page.next_after.toLowerCase() !== previous)
    )
      throw new Error("unavailable");
    return page;
  });
}
