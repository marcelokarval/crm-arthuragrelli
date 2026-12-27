import { defineConfig } from "vitest/config";
import { fileURLToPath } from "node:url";

// Allowlist sintética fechada; não usa o setup que carrega ambiente local.
export default defineConfig({
  envDir: false,
  resolve: { alias: { "@": fileURLToPath(new URL("../../", import.meta.url)) } },
  test: {
    environment: "jsdom",
    maxWorkers: 2,
    testTimeout: 15_000,
    setupFiles: ["@testing-library/jest-dom/vitest"],
    include: [
      "app/app/journey/_components/analytics/AnalyticsCanvas.test.tsx",
      "app/app/journey/_components/analytics/AnalyticsFilters.test.tsx",
      "app/app/journey/_components/analytics/AnalyticsFilterEditor.test.tsx",
      "app/app/journey/_components/analytics/JourneyAnalytics.test.tsx",
      "app/app/journey/_components/analytics/AnalyticsWorkspace.test.tsx",
    ],
  },
});
