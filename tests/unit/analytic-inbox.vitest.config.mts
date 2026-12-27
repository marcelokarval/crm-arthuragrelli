import { defineConfig } from "vitest/config";
import { fileURLToPath } from "node:url";

export default defineConfig({
  envDir: false,
  resolve: { alias: { "@": fileURLToPath(new URL("../../", import.meta.url)) } },
  test: {
    environment: "jsdom",
    environmentOptions: { jsdom: { pretendToBeVisual: true } },
    setupFiles: ["tests/unit/analytic-inbox.setup.ts"],
    maxWorkers: 2,
    include: [
      "tests/unit/analytic-operational-text.test.tsx",
      "tests/unit/composer-redesign-preservation.test.tsx",
      "tests/unit/composer-note-mode.test.tsx",
      "tests/unit/composer-attach.test.tsx",
      "tests/unit/composer-colar-imagem.test.tsx",
      "tests/unit/composer-template-menu.test.tsx",
      "tests/unit/composer-audio-recorder.test.tsx",
      "tests/unit/composer-emoji.test.tsx",
      "tests/unit/analytic-compounds.test.tsx",
    ],
  },
});
