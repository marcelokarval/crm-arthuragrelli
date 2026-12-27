import { defineConfig } from "vitest/config";
import { fileURLToPath } from "node:url";

// Provas puras: sem setup/.env, banco ou serviços.
export default defineConfig({
  resolve: { alias: { "@": fileURLToPath(new URL("../../", import.meta.url)) } },
  test: { environment: "node", setupFiles: [], include: ["tests/unit/branding-analitica.test.tsx", "tests/unit/branding-marca-css.test.ts"] },
});
