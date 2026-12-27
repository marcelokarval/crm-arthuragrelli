import { readFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { LogotipoAnalitico, SimboloAnalitico } from "@/components/branding/MarcaAnalitica";
import { apresentarMarcaAnalitica, BASE_ANALITICA, tokensDaMarcaAnalitica } from "@/lib/branding/analitica";
import { cssDaMarca, cssDaMarcaAnalitica } from "@/lib/branding/css";
import { razaoDeContraste } from "@/lib/branding/contraste";
import { REGUA_DO_PRODUTO } from "@/lib/branding/regua-do-produto";
import { resolverMarca, type CorResolvida } from "@/lib/branding/resolve";
import { envelopeDeSemente } from "@/lib/branding/schema";

const resolver = (semente?: string) => resolverMarca(semente ? [{ origem: "instalacao", cor: envelopeDeSemente(semente) }] : [], REGUA_DO_PRODUTO);

describe("marca Analítica contextual", () => {
  it("apresenta AGX 03A apenas no fallback sem nome/logo explícitos", () => {
    expect(apresentarMarcaAnalitica(resolver())).toEqual({ name: "AGX Media", initial: "AGX", logoUrl: null, usarMarcaPadrao: true });
    for (const origem of ["organizacao", "instalacao", "env"]) {
      for (const nome of ["Acme", resolver().name]) {
        const m = resolverMarca([{ origem, nome }], REGUA_DO_PRODUTO);
        expect(apresentarMarcaAnalitica(m)).toMatchObject({ name: nome, usarMarcaPadrao: false });
      }
      const m = resolverMarca([{ origem, logoUrl: "https://example.test/logo.svg" }], REGUA_DO_PRODUTO);
      expect(apresentarMarcaAnalitica(m)).toMatchObject({ logoUrl: "https://example.test/logo.svg", usarMarcaPadrao: false });
    }
  });
  it("migra nomes Agrelli configurados sem substituir logos explícitos de terceiros", () => {
    for (const nome of ["Agrelli", "Agrelli Local", " AGRELLI "]) {
      const marca = resolverMarca([{ origem: "instalacao", nome }], REGUA_DO_PRODUTO);
      expect(apresentarMarcaAnalitica(marca)).toMatchObject({ name: "AGX Media", usarMarcaPadrao: true });
      expect(apresentarMarcaAnalitica({ ...marca, logoUrl: "https://example.test/custom.svg" }).usarMarcaPadrao).toBe(false);
    }
    const marca = resolverMarca([{ origem: "instalacao", nome: "Agrelli Parceiro" }], REGUA_DO_PRODUTO);
    expect(apresentarMarcaAnalitica(marca).usarMarcaPadrao).toBe(false);
  });
  it("preserva precedência por campo e resolução legada", () => {
    const m = resolverMarca([{ origem: "organizacao", cor: envelopeDeSemente("#a22e59") }, { origem: "instalacao", nome: "Empresa", logoUrl: "https://example.test/logo.svg" }], REGUA_DO_PRODUTO);
    expect(apresentarMarcaAnalitica(m)).toMatchObject({ name: "Empresa", usarMarcaPadrao: false });
    expect(m.origens).toMatchObject({ nome: "instalacao", cor: "organizacao" });
    expect(cssDaMarca(m.cor).css).toContain(":root:root");
    expect(cssDaMarca(m.cor).css).not.toContain("data-visual-mode");
  });
  it("mantém geometria AGX 03A, nome acessível e modo decorativo", () => {
    const logo = renderToStaticMarkup(<LogotipoAnalitico nome="Agrelli" />);
    expect(logo).toContain('viewBox="0 0 561 108"');
    expect(logo).toContain('aria-label="Agrelli"');
    expect(logo.match(/<path /g)).toHaveLength(7);
    expect(logo).not.toContain("<text");
    expect(logo).toContain('fill="#155EEF"');
    const simbolo = renderToStaticMarkup(<SimboloAnalitico nome="Agrelli" decorativo />);
    expect(simbolo).toContain('viewBox="0 0 112 108"');
    expect(simbolo).toContain('aria-hidden="true"');
    expect(simbolo).not.toContain("aria-label");
  });
});

describe("emissão e contraste Analítico", () => {
  it("espelho de cálculo coincide com a fonte CSS canônica nos dois temas", () => {
    const css = readFileSync("lib/ui/identidade-analitica.css", "utf8");
    const blocos = [...css.matchAll(/\{([^{}]+)\}/g)].map((x) => x[1]!);
    const nomes = { bg: "bg", surface: "surface", elevated: "surface-elevated", accent: "accent", hover: "accent-hover", fg: "accent-fg", soft: "accent-soft", link: "link", focus: "focus" };
    for (const [i, tema] of (["claro", "escuro"] as const).entries()) {
      for (const [campo, token] of Object.entries(nomes)) {
        expect(blocos[i]).toContain(`--color-${token}: ${BASE_ANALITICA[tema][campo as keyof typeof nomes]};`);
      }
    }
  });
  it("não reaproveita paleta Sage para ausência, identidade ou marca acromática", () => {
    for (const cor of [null, resolver("#888888").cor, { ...resolver("#efb500").cor!, papel: "identidade" } as unknown as CorResolvida]) {
      for (const tema of ["claro", "escuro"] as const) {
        const t = tokensDaMarcaAnalitica(cor, tema);
        expect(t["--color-accent"]).toBe(BASE_ANALITICA[tema].accent);
        expect(t["--color-link"]).toBe(BASE_ANALITICA[tema].link);
      }
    }
  });
  it("cobalto explícito reproduz a base sem depender de origem ou identidade da marca", () => {
    for (const origem of ["organizacao", "instalacao", "env"]) {
      for (const nome of ["Acme", "Agrelli"]) {
        const marca = resolverMarca([{ origem, nome, cor: envelopeDeSemente("#155EEF") }], REGUA_DO_PRODUTO);
        for (const tema of ["claro", "escuro"] as const) {
          const b = BASE_ANALITICA[tema];
          expect(tokensDaMarcaAnalitica(marca.cor, tema)).toEqual({
            "--color-brand": b.accent,
            "--color-accent": b.accent,
            "--color-accent-hover": b.hover,
            "--color-accent-fg": b.fg,
            "--color-accent-soft": b.soft,
            "--color-link": b.link,
            "--color-focus": b.focus,
          });
          // O limite do controle usa focus; fill e hover guardam o texto branco.
          for (const fundo of [b.bg, b.surface, b.elevated]) {
            expect(razaoDeContraste(b.focus, fundo)).toBeGreaterThanOrEqual(3);
          }
          for (const fill of [b.accent, b.hover]) {
            expect(razaoDeContraste(b.fg, fill)).toBeGreaterThanOrEqual(4.5);
          }
        }
      }
    }
  });
  it("outra semente cromática continua personalizada mesmo com nome Agrelli", () => {
    const cor = resolver("#a22e59").cor;
    const nomeAgrelli = resolverMarca([{ origem: "organizacao", nome: "Agrelli", cor: envelopeDeSemente("#a22e59") }], REGUA_DO_PRODUTO);
    for (const tema of ["claro", "escuro"] as const) {
      const t = tokensDaMarcaAnalitica(cor, tema);
      expect(tokensDaMarcaAnalitica(nomeAgrelli.cor, tema)).toEqual(t);
      expect(t["--color-brand"]).toBe("#a22e59");
      expect(t["--color-accent"]).not.toBe(BASE_ANALITICA[tema].accent);
      expect(t["--color-accent-soft"]).not.toBe(BASE_ANALITICA[tema].soft);
      for (const fundo of [BASE_ANALITICA[tema].bg, BASE_ANALITICA[tema].surface, BASE_ANALITICA[tema].elevated]) {
        expect(razaoDeContraste(t["--color-accent"]!, fundo)).toBeGreaterThanOrEqual(3);
      }
    }
  });
  it("fornece contorno contrastante para thumb branco sobre marca clara no escuro", () => {
    for (const seed of ["#ffff00", "#f5c518"]) {
      const t = tokensDaMarcaAnalitica(resolver(seed).cor, "escuro");
      // Reproduz a insuficiência do branco; a frente da marca usada no contorno
      // identifica o thumb sem escurecer seu preenchimento ou alterar a semente.
      expect(razaoDeContraste("#ffffff", t["--color-accent"]!)).toBeLessThan(3);
      expect(razaoDeContraste(t["--color-accent-fg"]!, t["--color-accent"]!)).toBeGreaterThanOrEqual(4.5);
      expect(t["--color-brand"]).toBe(seed);
    }
    for (const tema of ["claro", "escuro"] as const) {
      const t = tokensDaMarcaAnalitica(resolver("#155eef").cor, tema);
      expect(t["--color-accent-fg"]).toBe("#ffffff");
      expect(razaoDeContraste(t["--color-accent-fg"]!, t["--color-accent"]!)).toBeGreaterThanOrEqual(4.5);
    }
  });
  it("mede link/foco/ação/hover contra as superfícies reais para sementes adversariais", () => {
    for (const seed of ["#155eef", "#ff0000", "#00ff00", "#0000ff", "#ffff00", "#f5c518", "#0f172a", "#ef88da", "#008080", "#aa33ff", "#ffffff", "#000000"]) {
      const cor = resolver(seed).cor;
      for (const tema of ["claro", "escuro"] as const) {
        const b = BASE_ANALITICA[tema];
        const t = tokensDaMarcaAnalitica(cor, tema);
        for (const fundo of [b.bg, b.surface, b.elevated, t["--color-accent-soft"]!]) {
          expect(razaoDeContraste(t["--color-link"]!, fundo), `${seed} ${tema} link`).toBeGreaterThanOrEqual(4.5);
          expect(razaoDeContraste(t["--color-focus"]!, fundo), `${seed} ${tema} foco`).toBeGreaterThanOrEqual(3);
        }
        for (const papel of ["--color-accent", "--color-accent-hover"]) {
          expect(razaoDeContraste(t["--color-accent-fg"]!, t[papel]!)).toBeGreaterThanOrEqual(4.5);
        }
      }
    }
  });
  it("emite conjunto completo nos dois temas e seletor interno restrito ao piloto", () => {
    const css = cssDaMarcaAnalitica(resolver("#f5c518").cor).css!;
    expect(css).toContain('body:has([data-visual-mode="analytic"]):has([data-marca-org])');
    expect(css).toContain('html[data-theme="dark"] body:has(');
    expect(css).not.toContain(":root");
    const [claro, escuro] = [...css.matchAll(/\{([^{}]+)\}/g)].map((b) => [...b[1]!.matchAll(/(--[\w-]+):/g)].map((t) => t[1]));
    expect(claro).toHaveLength(7);
    expect(claro).toEqual(escuro);
    expect(css).not.toContain("--color-success");
  });
  it("recusa semente adulterada sem CSS parcial ou throw", () => {
    expect(cssDaMarcaAnalitica({ ...resolver("#ff0000").cor!, semente: "</style><script>" })).toMatchObject({ css: null, motivos: [{ codigo: "valor_fora_da_allowlist" }] });
  });
});
