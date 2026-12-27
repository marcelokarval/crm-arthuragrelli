import { defineConfig } from "vitest/config";
import { fileURLToPath } from "node:url";

// Gate focal sem o setup do produto, leitura de ambientes ou serviços reais.
export default defineConfig({
  resolve: { alias: { "@": fileURLToPath(new URL("../../", import.meta.url)) } },
  test: {
    environment: "jsdom",
    setupFiles: ["@testing-library/jest-dom/vitest"],
    include: [
      "tests/unit/analytic-structure.test.tsx",
      "tests/unit/analytic-controls.test.tsx",
      "lib/ui/analytic-information.test.tsx",
      "components/ui/analytic-overlays.test.tsx",
      "components/ui/sonner.test.tsx",
    ],
  },
});
