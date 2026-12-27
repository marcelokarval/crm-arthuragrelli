import { defineConfig } from "vitest/config";
import { fileURLToPath } from "node:url";

// Shell puramente React: não lê setup/.env nem usa serviços ou dados reais.
export default defineConfig({
  envDir: false,
  resolve: { alias: { "@": fileURLToPath(new URL("../../", import.meta.url)) } },
  test: { environment: "jsdom", setupFiles: [], include: ["components/shell/AnalyticShellFrame.test.tsx", "app/app/_components/AppShell.test.tsx"] },
});
