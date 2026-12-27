import { defineConfig } from "vitest/config";
import path from "node:path";

export default defineConfig({
  test: {
    environment: "node",
    setupFiles: [],
    include: ["lib/branding/icone-imagem.test.tsx"],
  },
  resolve: { alias: { "@": path.resolve(import.meta.dirname, "../..") } },
});
