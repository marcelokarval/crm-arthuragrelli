/** Apresentação contextual: não altera marca persistida ou identidade de autenticação. */
import { identidadeAgrelli } from "./identidade-agrelli";
import type { Branding } from "@/lib/branding";
import { LIMIAR_ACROMATICO, melhorFrenteSobre, razaoDeContraste } from "./contraste";
import { compor, deltaEOklab, hexParaOklch, normalizarHex, rampaDeSemente } from "./rampa";
import type { CorResolvida, MarcaResolvida } from "./resolve";

export type ApresentacaoDaMarcaAnalitica = Branding & { readonly usarMarcaPadrao: boolean };
export function apresentarMarcaAnalitica(marca: MarcaResolvida): ApresentacaoDaMarcaAnalitica {
  const usarMarcaPadrao = (marca.origens.nome === "padrao" && marca.logoUrl === null) || identidadeAgrelli(marca.name, marca.logoUrl);
  return usarMarcaPadrao
    ? { name: "AGX Media", initial: "AGX", logoUrl: null, usarMarcaPadrao }
    : { name: marca.name, initial: marca.initial, logoUrl: marca.logoUrl, usarMarcaPadrao };
}

// Espelho mínimo para cálculo puro sem filesystem no runtime. O teste compara
// cada valor com a fonte canônica lib/ui/identidade-analitica.css.
export const BASE_ANALITICA = {
  claro: { bg: "#f5f7fa", surface: "#ffffff", elevated: "#eef2f6", accent: "#155eef", hover: "#104bc5", fg: "#ffffff", soft: "#eaf0ff", link: "#104bc5", focus: "#155eef" },
  escuro: { bg: "#11151b", surface: "#181f28", elevated: "#222c38", accent: "#155eef", hover: "#104bc5", fg: "#ffffff", soft: "#1d3155", link: "#91b8ff", focus: "#91b8ff" },
} as const;
export type TemaAnalitico = keyof typeof BASE_ANALITICA;
export type TokensDaMarcaAnalitica = Readonly<Record<string, string>>;

/** Recalcula sobre as superfícies novas; nunca reaproveita pares medidos no Sage. */
export function tokensDaMarcaAnalitica(cor: CorResolvida | null, tema: TemaAnalitico): TokensDaMarcaAnalitica {
  const b = BASE_ANALITICA[tema];
  let accent: string = b.accent;
  let hover: string = b.hover;
  let fg: string = b.fg;
  let soft: string = b.soft;
  let link: string = b.link;
  let focus: string = b.focus;
  const marca = cor ? normalizarHex(cor.semente) : b.accent;
  // Cobalto explícito tem os mesmos papéis aprovados da base. A decisão usa
  // somente a semente normalizada; nome, logo, origem e tenant não participam.
  if (marca !== b.accent && cor?.papel === "accent" && cor.derivada && hexParaOklch(marca).C >= LIMIAR_ACROMATICO) {
    const candidatos = [...new Set([marca, ...rampaDeSemente(marca), "#000000", "#ffffff"])];
    const bases = [b.bg, b.surface, b.elevated];
    const cabe = (valor: string, fundos: readonly string[], piso: number) => fundos.every((fundo) => razaoDeContraste(valor, fundo) >= piso);
    const proximos = [...candidatos].sort((a, c) => deltaEOklab(a, marca) - deltaEOklab(c, marca));
    accent = proximos.find((c) => cabe(c, bases, 3)) ?? b.accent;
    fg = melhorFrenteSobre(accent);
    hover = proximos.find((c) => c !== accent && cabe(c, bases, 3) && razaoDeContraste(fg, c) >= 4.5) ?? accent;
    soft = compor(marca, tema === "claro" ? 0.08 : 0.12, b.surface);
    const fundos = [...bases, soft];
    link = proximos.find((c) => cabe(c, fundos, 4.5)) ?? b.link;
    focus = proximos.find((c) => cabe(c, fundos, 3)) ?? b.focus;
  }
  // Mesmo conjunto nos dois temas; estados success/warning/error/info não são
  // derivados pela marca e continuam completos na fonte CSS canônica.
  return {
    "--color-brand": marca,
    "--color-accent": accent,
    "--color-accent-hover": hover,
    "--color-accent-fg": fg,
    "--color-accent-soft": soft,
    "--color-link": link,
    "--color-focus": focus,
  };
}
