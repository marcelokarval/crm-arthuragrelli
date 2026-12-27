import { defineConfig } from "vitest/config";
import { fileURLToPath } from "node:url";

// Casca e fallback puros; sem setup local, env ou serviços.
export default defineConfig({
  envDir: false,
  resolve: { alias: { "@": fileURLToPath(new URL("../../", import.meta.url)) } },
  test: {
    environment: "jsdom",
    setupFiles: ["@testing-library/jest-dom/vitest"],
    maxWorkers: 2,
    include: [
      "tests/unit/analytic-review-reason.test.tsx",
      "components/admin/tenants/TenantOverview.test.tsx",
      "tests/unit/analytic-platform-detail.test.tsx",
      "tests/unit/analytic-platform-content.test.tsx",
      "tests/unit/analytic-global-error.test.tsx",
      "tests/unit/admin-shell-tooltip.test.tsx",
      "tests/unit/analytic-onboarding-layout.test.tsx",
      "tests/unit/marca-na-fachada-de-acesso.test.tsx",
      "tests/unit/onboarding-tem-saida.test.tsx",
    ],
  },
});
