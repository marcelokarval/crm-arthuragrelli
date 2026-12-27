import { defineConfig } from "vitest/config";
import { fileURLToPath } from "node:url";

// Gate puro da fronteira pública; não carrega setup/.env ou serviços reais.
export default defineConfig({
  resolve: { alias: { "@": fileURLToPath(new URL("../../", import.meta.url)) } },
  test: {
    environment: "node",
    setupFiles: [],
    include: ["lib/auth/public-paths.test.ts"],
  },
});
