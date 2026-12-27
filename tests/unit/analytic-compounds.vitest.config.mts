import { defineConfig } from "vitest/config";
import { fileURLToPath } from "node:url";
export default defineConfig({
  resolve: { alias: { "@": fileURLToPath(new URL("../../", import.meta.url)) } },
  test: {
    environment: "jsdom",
    setupFiles: ["@testing-library/jest-dom/vitest"],
    include: ["tests/unit/analytic-compounds.test.tsx", "tests/unit/inbox-filters-scope.test.tsx", "tests/unit/analytic-controls.test.tsx", "tests/unit/nav-hub.test.tsx", "tests/unit/command-palette.test.tsx"],
  },
});
