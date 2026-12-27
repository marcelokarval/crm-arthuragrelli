import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  envDir: false,
  resolve: { alias: { "@": fileURLToPath(new URL("../../../../", import.meta.url)) } },
  test: { environment: "jsdom", setupFiles: [], include: ["app/app/metrics/_components/MetricsClient.visual.test.tsx"] },
});
