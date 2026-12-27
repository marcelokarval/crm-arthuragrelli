import { defineConfig } from "vitest/config";
import { fileURLToPath } from "node:url";

/** Recorte UI sem setup global, ambientes ou serviços. */
export default defineConfig({
  envDir: false,
  resolve: { alias: { "@": fileURLToPath(new URL("../../", import.meta.url)) } },
  test: {
    environment: "jsdom",
    setupFiles: [],
    include: ["components/ui/checkbox.test.tsx", "app/design-agrelli/_components/control-specimens.test.tsx", "app/design-agrelli/_components/token-diagnostics.test.tsx"],
  },
});
