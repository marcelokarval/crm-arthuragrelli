/**
 * O ROTEIRO DO KIT E O GUIA DE INSTALAÇÃO CONTAM A MESMA HISTÓRIA.
 *
 * `hostgator-setup-kit/CLAUDE.md` é o que o Claude Code lê quando a pessoa
 * "joga a pasta no chat" numa VPS sem clone; `.agents/skills/deskcomm-instalar/`
 * é o guia completo, embutido no repositório para os cinco CLIs. Dois textos
 * sobre a mesma instalação envelhecem em ritmos diferentes — e foi medido: em
 * 2026-09-08 o roteiro do kit estava errado em quatro pontos (MFA obrigatório,
 * só Anthropic, sem token do Supabase, `--yes` com o .env do exemplo), enquanto
 * o `install.sh` já fazia o certo há semanas.
 *
 * Este arquivo prende (a) o ponteiro do roteiro para o guia, (b) as frases que
 * salvam instalação nos DOIS lugares, e (c) a ausência das afirmações vencidas —
 * inclusive no banner final do próprio `install.sh`, que repetia o erro do MFA.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

const RAIZ = process.cwd();
const ler = (p: string) => readFileSync(join(RAIZ, p), "utf8");

const ROTEIRO = ler("hostgator-setup-kit/CLAUDE.md");
const GUIA = ler(".agents/skills/deskcomm-instalar/SKILL.md");
const REFERENCIAS = [
  "o-que-a-instalacao-pede",
  "problemas-e-armadilhas",
  "scripts-do-kit",
  "dominio-e-dns",
  "supabase",
  "agencia",
].map((n) => ler(`.agents/skills/deskcomm-instalar/references/${n}.md`));
const GUIA_INTEIRO = [GUIA, ...REFERENCIAS].join("\n");
const INSTALL = ler("hostgator-setup-kit/install.sh");

/** As frases que, faltando, custam uma instalação inteira. */
const FRASES_QUE_SALVAM = [
  "Session pooler", // a connection string certa (a Direct é só IPv6)
  "registro A", // o DNS que o cadeado exige
  "SUPABASE_ACCESS_TOKEN", // o caminho que configura os links dos e-mails
  "OpenRouter", // os três provedores, não só a Anthropic
  "SENTRY_DSN=off", // telemetria com consentimento (issue #668)
];

/** Afirmações que já foram verdade e o código contradiz hoje. */
const FRASES_VENCIDAS = [
  "no primeiro login o CRM pede", // MFA deixou de ser forçado
  "pede a verificação em duas etapas", // idem, no banner do install.sh
  "por padrão os erros desta instalação são enviados", // a pergunta tem padrão NÃO enviar
];

describe("roteiro do kit × guia de instalação", () => {
  it.each(["README.md", "README.en.md", "README.es.md", "hostgator-setup-kit/README.md"])(
    "%s encaminha kits anteriores ao procedimento de migração e restauração",
    (arquivo) => {
      const guia = ler(arquivo);
      expect(guia).toContain("distribuicao-karval.md#primeira-migração-para-karval");
      expect(guia).toMatch(/GHCR[^\n]*distribuicao-karval\.md#primeira-migração-para-karval/);
      expect(guia).toContain("IMG_NS");
      expect(guia).toContain("distribuicao-karval.md#restaurar-o-banco");
      expect(guia).not.toContain("bash hostgator-setup-kit/restore.sh`");
      expect(guia).not.toMatch(/Private Git and GHCR|Git y GHCR privados/i);
    },
  );
  it("migra também o kit protegido do GHCR e confere o registro antes de chamar o novo kit", () => {
    const migracao = ler("docs/runbooks/distribuicao-karval.md")
      .split("## Primeira migração para Karval")[1]?.split("## Operação")[0];
    const registro = ler("hostgator-setup-kit/_common.sh").match(/^IMG_NS="[^"]+"$/m)?.[0];
    expect(registro).toBeTruthy();
    expect(migracao).toContain("GHCR");
    expect(migracao?.split("git checkout")[0]).toMatch(/git show "\$sha:hostgator-setup-kit\/_common\.sh"[\s\S]*source "\$helper"[\s\S]*docker login [^\n]+[\s\S]*trio_publicado "\$\{tag#v\}"/);
    expect(migracao?.split("git checkout")[1]?.split("bash hostgator-setup-kit/update.sh")[0]).toContain(`grep -Fxq '${registro}'`);
    expect(migracao).toMatch(/git checkout[\s\S]*SCHEMA_FAILED_RC=4[\s\S]*bash hostgator-setup-kit\/update.sh/);
  });

  it.each(["deploy-selfhost/README.md", "deploy-hostgator/README.md", "runbooks/cloudpanel.md"])("%s separa a receita histórica da distribuição Agrelli", arquivo => {
    const guia = ler(`docs/${arquivo}`);
    const inicio = guia.split("melgarafael/DeskcommCRM")[0]!;
    expect(inicio).toMatch(/histórica.*distribuicao-karval\.md/i);
    expect(guia).not.toContain(ler("hostgator-setup-kit/_common.sh").match(/^IMG_NS="([^"]+)"$/m)![1]);
    expect(ler("docs/index.md")).not.toMatch(/ativar-packaging\.md.*pacote público/);
  });

  it.each(["README.md", "README.en.md", "README.es.md", "hostgator-setup-kit/README.md", "hostgator-setup-kit/CLAUDE.md",
    ".agents/skills/deskcomm-instalar/SKILL.md", ".claude/skills/deskcomm-instalar/SKILL.md"])("%s interrompe a instalação se o login falhar", arquivo => {
    const guia = ler(arquivo);
    const registro = ler("hostgator-setup-kit/_common.sh").match(/^IMG_NS="([^"]+)"$/m)![1];
    const blocos = [...guia.matchAll(/```bash\n([\s\S]*?)```/g)].map(m => m[1]!)
      .filter(t => t.includes("bash hostgator-setup-kit/install.sh"));
    expect(guia).toMatch(/Compose v2.*Buildx/);
    expect(blocos.length).toBeGreaterThan(0);
    for (const bloco of blocos) {
      const linhas = bloco.trim().split("\n").map(l => l.trim());
      const instalar = linhas.findIndex(l => l.startsWith("bash hostgator-setup-kit/install.sh"));
      expect(linhas[instalar - 1]).toBe(`docker login ${registro} &&`);
    }
  });

  it.each([".agents", ".claude"])("%s instala o clone Karval com login prévio", pasta => {
    const guia = ler(`${pasta}/skills/deskcomm-instalar/SKILL.md`);
    const registro = ler("hostgator-setup-kit/_common.sh").match(/^IMG_NS="([^"]+)"$/m)![1];
    for (const nome of ["dominio-e-dns", "problemas-e-armadilhas"]) {
      const texto = ler(`${pasta}/skills/deskcomm-instalar/references/${nome}.md`);
      expect(texto).toContain("distribuicao-karval.md#cloudpanel");
      expect(texto).not.toContain("docs/runbooks/cloudpanel.md");
    }
    expect(guia).not.toContain("melgarafael/DeskcommCRM.git");
    const clone = guia.indexOf("git clone https://github.com/marcelokarval/crm-arthuragrelli.git karval-crm");
    const login = guia.indexOf(`docker login ${registro}`);
    expect(clone).toBeGreaterThan(0);
    expect(login).toBeGreaterThan(clone);
    expect(guia.indexOf("bash hostgator-setup-kit/install.sh", clone)).toBeGreaterThan(login);
  });

  it("a retomada na mesma tag exige reaplicação explícita e verificação do banco", () => {
    const retomada = ler("docs/runbooks/distribuicao-karval.md")
      .split("**Retomada após falha ou interrupção:")[1]?.split("## Restaurar o banco")[0];
    expect(retomada).toMatch(/rmdir -- \.karval-schema-pendente[\s\S]*bash hostgator-setup-kit\/update\.sh --to vX\.Y\.Z --force/);
    expect(retomada).toContain("Nada a atualizar");
    expect(retomada).toContain("banco atualizado");
  });

  it.each(["supabase", "scripts-do-kit"])("%s orienta restauração isolada nos dois guias", (nome) => {
    const guia = (dir: string) => ler(`${dir}/skills/deskcomm-instalar/references/${nome}.md`);
    expect(guia(".agents")).toBe(guia(".claude"));
    expect(guia(".agents")).toContain("banco vazio e isolado");
    expect(guia(".agents")).toContain("distribuicao-karval.md#restaurar-o-banco");
  });

  it("o roteiro aponta para o guia embutido", () => {
    expect(ROTEIRO).toContain(".agents/skills/deskcomm-instalar/SKILL.md");
  });

  it.each(FRASES_QUE_SALVAM)("a frase %j está no roteiro E no guia", (frase) => {
    expect(ROTEIRO, `roteiro do kit sem: ${frase}`).toContain(frase);
    expect(GUIA_INTEIRO, `guia sem: ${frase}`).toContain(frase);
  });

  it("os dois dizem que a verificação em duas etapas é opcional", () => {
    expect(ROTEIRO).toMatch(/duas etapas é opcional/i);
    expect(GUIA).toMatch(/duas etapas é opcional/i);
  });

  it.each(FRASES_VENCIDAS)("a afirmação vencida %j não sobreviveu em lugar nenhum", (frase) => {
    for (const [nome, texto] of [
      ["hostgator-setup-kit/CLAUDE.md", ROTEIRO],
      ["deskcomm-instalar", GUIA_INTEIRO],
      ["hostgator-setup-kit/install.sh", INSTALL],
    ] as const) {
      const linhasQueAfirmam = texto
        .split("\n")
        // Citar o erro passado ("o banner dizia…") é permitido; afirmar, não.
        .filter((l) => l.includes(frase) && !/dizia|era a regra|mediu|afirmava/.test(l));
      expect(linhasQueAfirmam, `${nome} ainda afirma: ${frase}`).toEqual([]);
    }
  });

  it("o banner final do install.sh reflete a escolha de telemetria em vez de afirmar um padrão", () => {
    expect(INSTALL).toContain("telemetria_no_banner()");
    expect(INSTALL).toMatch(/if \[ "\$\{SENTRY_DSN:-\}" = "off" \]/);
  });
});
