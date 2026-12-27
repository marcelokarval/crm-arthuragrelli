import { defineConfig } from "vitest/config";
import { fileURLToPath } from "node:url";
export default defineConfig({
  envDir: false,
  resolve: { alias: { "@": fileURLToPath(new URL("../../", import.meta.url)) } },
  test: { environment: "jsdom", setupFiles: [], include: ["components/shell/AnalyticNavigation.test.tsx", "components/shell/AnalyticShellFrame.test.tsx", "lib/navigation/analytic.test.ts"] },
});
