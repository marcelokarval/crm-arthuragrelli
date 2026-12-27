import { defineConfig } from "vitest/config";
import { fileURLToPath } from "node:url";

// Apenas apresentação/descrição pura; não carrega setup, ambiente ou serviços.
export default defineConfig({
  envDir: false,
  resolve: { alias: { "@": fileURLToPath(new URL("../../../", import.meta.url)) } },
  test: {
    environment: "node",
    maxWorkers: 2,
    setupFiles: [],
    include: [
      "app/app/ai/followups/[id]/_components/nodes/nodeVisuals.test.ts",
      "app/app/ai/agents/_components/AgentStatusBadge.test.ts",
    ],
  },
});
