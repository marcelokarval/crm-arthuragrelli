// @vitest-environment node
import { mkdtempSync, mkdirSync, writeFileSync, symlinkSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, it } from "vitest";
import { listarSkills } from "../../scripts/skills-embutidas/espelho";
it("a distribuição enumera diretórios do projeto sem seguir skills locais injetadas", () => {
  const root = mkdtempSync(join(tmpdir(), "agrelli-skill-test-"));
  try {
    const source = join(root, ".agents/skills");
    mkdirSync(join(source, "produto"), {recursive:true});
    mkdirSync(join(root, "pessoal"));
    writeFileSync(join(source, "produto/SKILL.md"), "fixture");
    writeFileSync(join(root, "pessoal/SKILL.md"), "fixture pessoal");
    symlinkSync(join(root, "pessoal"), join(source, "injetada"), "dir");
    expect(listarSkills(root)).toEqual(["produto"]);
  } finally { rmSync(root, {recursive:true,force:true}); }
});
