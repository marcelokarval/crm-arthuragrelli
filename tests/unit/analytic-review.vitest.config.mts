import { defineConfig } from "vitest/config";
import { fileURLToPath } from "node:url";

// Lista literal, sem env/setup do projeto nem descoberta de seeds.
export default defineConfig({
  envDir: false,
  resolve: { alias: { "@": fileURLToPath(new URL("../../", import.meta.url)) } },
  test: {
    environment: "jsdom",
    setupFiles: ["@testing-library/jest-dom/vitest"],
    maxWorkers: 2,
    include: [
      "tests/unit/analytic-review-meta.test.tsx",
      "tests/unit/analytic-review-cases.test.tsx",
      "tests/unit/analytic-review-editor.test.tsx",
      "tests/unit/analytic-review-access-content.test.tsx",
      "tests/unit/analytic-review-brand.test.tsx",
      "tests/unit/analytic-review-contact.test.tsx",
      "tests/unit/analytic-review-journey.test.tsx",
      "tests/unit/analytic-review-inbox.test.tsx",
      "components/inbox/MessageBubble.test.tsx",
    ],
  },
});
