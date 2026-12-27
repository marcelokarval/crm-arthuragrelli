import { defineConfig } from "vitest/config";
import { fileURLToPath } from "node:url";

/** Recorte comercial sem setup que carrega ambientes/serviços locais. */
export default defineConfig({
  envDir: false,
  resolve: { alias: { "@": fileURLToPath(new URL("../../", import.meta.url)) } },
  test: {
    environment: "jsdom",
    maxWorkers: 2,
    globals: true,
    setupFiles: ["@testing-library/jest-dom/vitest"],
    include: [
      "components/kanban/OwnerBadge.test.tsx",
      "app/app/kanban/_client.test.tsx",
      "lib/kanban/card-state.test.ts",
      "lib/kanban/owner.test.ts",
      "tests/unit/selecao-do-quadro.test.ts",
      "tests/unit/card-score.test.ts",
      "tests/unit/kanban-atalho-conversa.test.tsx",
    ],
  },
});
