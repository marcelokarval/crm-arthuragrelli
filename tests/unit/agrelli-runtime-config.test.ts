import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

describe("configuração do runtime local Agrelli", () => {
  const fonte = fs.readFileSync(path.resolve(process.cwd(), "next.config.ts"), "utf8");

  it("aceita somente a origem de desenvolvimento LAN autorizada", () => {
    expect(fonte).toContain('allowedDevOrigins: ["10.0.0.10"]');
    expect(fonte).not.toMatch(/allowedDevOrigins:\s*\[[^\]]*\*/s);
  });

  it("fixa as raízes de tracing e Turbopack no próprio repositório", () => {
    expect(fonte).toContain("outputFileTracingRoot: repositoryRoot");
    expect(fonte).toContain("turbopack: { root: repositoryRoot }");
  });
});
