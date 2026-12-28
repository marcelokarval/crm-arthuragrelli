import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

describe("configuração do runtime local Agrelli", () => {
  const fonte = fs.readFileSync(path.resolve(process.cwd(), "next.config.ts"), "utf8");

  it("aceita somente a LAN autorizada e os dois endereços de loopback do HMR", () => {
    expect(fonte).toContain('allowedDevOrigins: ["10.0.0.10", "127.0.0.1", "localhost"]');
    expect(fonte).not.toMatch(/allowedDevOrigins:\s*\[[^\]]*\*/s);
  });

  it("fixa as raízes de tracing e Turbopack no próprio repositório", () => {
    expect(fonte).toContain("outputFileTracingRoot: repositoryRoot");
    expect(fonte).toContain("turbopack: { root: repositoryRoot }");
  });
});
