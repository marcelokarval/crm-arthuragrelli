import { defineConfig } from "vitest/config";
import { fileURLToPath } from "node:url";

// Composição real, hooks simulados: sem setup local, .env ou serviços.
export default defineConfig({
  envDir: false,
  resolve: { alias: { "@": fileURLToPath(new URL("../../", import.meta.url)) } },
  test: {
    environment: "jsdom",
    setupFiles: ["@testing-library/jest-dom/vitest"],
    include: ["tests/unit/nav-hub.test.tsx", "app/app/kanban/_client.test.tsx"],
  },
});
