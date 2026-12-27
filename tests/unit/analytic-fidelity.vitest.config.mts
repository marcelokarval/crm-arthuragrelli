import { defineConfig } from "vitest/config";
import { fileURLToPath } from "node:url";

// Allowlist fechada. Não usar descoberta geral: specs E2E legadas têm seeds
// no carregamento do módulo, antes de qualquer teste ou hook.
export default defineConfig({
  envDir: false,
  resolve: { alias: { "@": fileURLToPath(new URL("../../", import.meta.url)) } },
  test: {
    environment: "jsdom",
    setupFiles: ["@testing-library/jest-dom/vitest"],
    maxWorkers: 2,
    testTimeout: 60000,
    include: [
      "tests/unit/chat-thread-keyboard.test.tsx",
      "tests/unit/branding-analitica.test.tsx",
      "tests/unit/analytic-structure.test.tsx",
      "tests/unit/analytic-controls.test.tsx",
      "lib/ui/analytic-information.test.tsx",
      "components/ui/analytic-overlays.test.tsx",
      "components/ui/sonner.test.tsx",
      "tests/unit/nav-hub.test.tsx",
      "app/app/kanban/_client.test.tsx",
      "components/inbox/InboxLayout.analytic.test.tsx",
      "components/ui/checkbox.test.tsx",
      "app/design-agrelli/_components/control-specimens.test.tsx",
      "app/design-agrelli/_components/token-diagnostics.test.tsx",
      "lib/theme.test.tsx",
      "tests/unit/i18n-espanhol-cobre-a-tela.test.ts",
    ],
  },
});
