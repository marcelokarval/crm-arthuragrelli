import { defineConfig } from "vitest/config";
import { fileURLToPath } from "node:url";

// Lista literal: sem env local, setup de serviços ou descoberta E2E.
export default defineConfig({
  envDir: false,
  resolve: { alias: { "@": fileURLToPath(new URL("../../../../../", import.meta.url)) } },
  test: {
    environment: "jsdom",
    setupFiles: ["@testing-library/jest-dom/vitest"],
    maxWorkers: 2,
    testTimeout: 15000,
    include: [
      "app/app/journey/_components/analytics/AnalyticsCockpit.test.tsx",
      "app/app/journey/_components/analytics/AnalyticsWorkspace.test.tsx",
      "app/app/journey/_components/analytics/JourneyAnalytics.test.tsx",
      "app/app/journey/_components/analytics/analytics-workspace.test.ts",
      "app/app/journey/_components/analytics/AnalyticsWorkspace.saved-views.test.tsx",
    ],
  },
});
