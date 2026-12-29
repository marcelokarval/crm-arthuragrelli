import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

/**
 * O CANAL `stable` MOVE EM BLOCO, NUNCA POR IMAGEM.
 *
 * ## O que aconteceu
 *
 * Medido no registro público durante o corte da v1.12.0 (issue #488), com sonda
 * de DIGEST — a ingênua ("a tag `stable` existe?") devolve `200` nas três e não
 * prova nada, porque `stable` existe desde a 1.11.0:
 *
 *     karval-crm          1.12.0   404
 *     karval-crm          stable   sha256:0235d02b…   ← 1.11.0
 *     karval-worker      stable   sha256:66c7bde4…   ← 1.12.0
 *     karval-scheduler   stable   sha256:ac6b87cc…   ← 1.12.0
 *
 * Quem instalasse por `stable` naquela janela recebia **app 1.11.0 com worker e
 * scheduler 1.12.0**. Os três serviços saem do mesmo repositório e compartilham
 * código; rodar dois numa versão e o terceiro noutra é um estado que nenhum
 * teste cobre e que ninguém escolheu.
 *
 * A causa foi de FORMA, não de conteúdo: `type=raw,value=stable` vivia dentro do
 * job da matriz, então cada imagem movia o canal sozinha, sem saber se as irmãs
 * conseguiram. O job do app morreu em `Set up Buildx` — antes de compilar
 * qualquer coisa — enquanto worker e scheduler seguiram até o fim e moveram o
 * ponteiro.
 *
 * ## Por que `fail-fast: true` não seria o conserto
 *
 * É o conserto óbvio e ele chega tarde: quando o job do app falhou, as irmãs já
 * tinham publicado e já tinham movido `stable`. Abortá-las não desfaz o que já
 * foi publicado. O que separa os dois atos é publicar por NÚMERO sempre (cada
 * imagem, independente — ninguém instala por um número que o instalador não
 * escreveu) e mover o CANAL num job final, quando o conjunto está completo.
 *
 * ## O que este arquivo prova, e o que ele NÃO prova
 *
 * Ele mede a FORMA do YAML. A prova de comportamento só existe num push de tag
 * real — é o único evento que move `stable` —, e quem a faz é o passo "As três
 * imagens…" de `release.yml`, que agora compara DIGEST e falha alto quando o
 * canal não acompanhou a versão. Aqui se guarda a estrutura que torna aquele
 * passo verdadeiro; lá se guarda o efeito.
 */
const RAIZ = process.cwd();
const publish = readFileSync(join(RAIZ, ".github/workflows/publish-image.yml"), "utf8");

/**
 * O corpo de um job, do cabeçalho até o próximo job.
 *
 * Começa no bloco `jobs:` de propósito: `on:` tem `  push:` na mesma indentação
 * de um job, e um helper que varra o arquivo inteiro devolveria aquilo como se
 * fosse job.
 */
function job(yml: string, nome: string): string {
  const linhas = yml.split("\n");
  const iJobs = linhas.findIndex((l) => /^jobs:\s*$/.test(l));
  if (iJobs === -1) return "";
  const i = linhas.findIndex((l, n) => n > iJobs && l === `  ${nome}:`);
  if (i === -1) return "";
  const fim = linhas.findIndex((l, n) => n > i && /^ {2}[A-Za-z0-9_-]+:\s*$/.test(l));
  return linhas.slice(i, fim === -1 ? undefined : fim).join("\n");
}

/** O mesmo corpo, sem os comentários. */
function corpo(yml: string, nome: string): string {
  const t = job(yml, nome);
  expect(t, `o job \`${nome}\` sumiu de publish-image.yml/release.yml`).not.toBe("");
  return t
    .split("\n")
    .filter((l) => !l.trimStart().startsWith("#"))
    .join("\n");
}

const IMAGENS = ["karval-crm", "karval-worker", "karval-scheduler"];

describe("o canal `stable` move em bloco", () => {
  it("o instrumento está vivo: enxerga os jobs de publish-image.yml", () => {
    // Controle positivo. Sem ele, um helper que parou de casar devolve "" e as
    // asserções de ausência abaixo passam por vacuidade — vigiando nada.
    expect(job(publish, "build-and-push")).not.toBe("");
    expect(job(publish, "imagens-ok")).not.toBe("");
    expect(job(publish, "build-and-push")).toContain("matrix:");
  });

  it("nenhuma imagem move o canal sozinha dentro da matriz", () => {
    const linhas = corpo(publish, "build-and-push")
      .split("\n")
      .filter((l) => l.includes("value=stable"));
    expect(
      linhas,
      "`stable` de volta na matriz: cada imagem volta a mover o canal sem saber das irmãs",
    ).toEqual([]);
  });

  it("o job de promoção espera as três imagens E o boot do app — nem uma a menos", () => {
    const needs = /needs:\s*\[([^\]]*)\]/.exec(corpo(publish, "promover-stable"))?.[1];
    expect(needs, "o job de promoção não declara `needs`").toBeDefined();
    // Conjunto exato, não `toContain`: exigir a presença de um deixaria remover
    // o outro, e é a remoção que reabre o buraco.
    expect(needs?.split(",").map((s) => s.trim()).sort()).toEqual([
      "build-and-push",
      "imagem-do-app-sobe",
    ]);
  });

  it("a promoção NÃO roda com `always()` — isso a faria promover por cima de uma irmã que falhou", () => {
    expect(corpo(publish, "promover-stable")).not.toMatch(/always\(\)/);
  });

  it("as três imagens são promovidas — o canal não anda pela metade nem aqui", () => {
    const t = corpo(publish, "promover-stable");
    for (const img of IMAGENS) expect(t, `a promoção não cita ${img}`).toContain(img);
  });

  it("a promoção REAPONTA o manifesto publicado, nunca reconstrói", () => {
    // Reconstruir o mesmo commit dá um digest DIFERENTE — foi o que aconteceu na
    // v1.3.0 e fez `stable` e `1.3.0` divergirem com o mesmo `revision`.
    // `imagetools create` copia o índice que já existe.
    expect(corpo(publish, "promover-stable")).toMatch(/imagetools create/);
  });

  it("a promoção exige autorização manual na main e versão explícita", () => {
    const cond = / {4}if:\s*(.+)/.exec(corpo(publish, "promover-stable"))?.[1] ?? "";
    expect(cond).toContain("github.event_name == 'workflow_dispatch'");
    expect(cond).toContain("github.ref == 'refs/heads/main'");
    expect(cond).toContain("inputs.confirmar");
    expect(corpo(publish, "build-and-push")).not.toMatch(/packages: write|login-action|docker push/);
  });

  it("a promoção declara o privilégio que ela usa, no menor escopo", () => {
    expect(publish).not.toContain("packages: write");
    const job = corpo(publish, "promover-stable");
    expect(job).toContain("environment: registro-crm");
    expect(job).toContain("secrets.CRM_REGISTRY_PASSWORD");
    expect(job).toContain("secrets.CRM_REGISTRY_USER");
    expect(job).not.toMatch(/actions\/checkout|docker build /);
    expect(corpo(publish, "build-and-push")).not.toContain("secrets.");
  });
});

describe("o corte da release confere o CANAL, não só a existência da versão", () => {
  it("compara DIGEST — `stable` e a versão têm de ser o mesmo manifesto", () => {
    const t = corpo(publish, "promover-stable");
    expect(t, "a conferência não lê digest: `200` na tag `stable` é satisfeito desde a 1.11.0").toContain(
      "Manifest.Digest",
    );
    expect(t, "a conferência não olha o canal `stable`").toContain("stable");
    for (const img of IMAGENS) expect(t, `a conferência não cobre ${img}`).toContain(img);
    expect(t).toMatch(/::error::/);
  });
});
