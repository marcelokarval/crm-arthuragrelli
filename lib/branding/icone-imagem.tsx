import { identidadeAgrelli } from "./identidade-agrelli";
import { ImageResponse } from "next/og";

import { marcaEhADoProduto } from "@/lib/branding";
import { letraDoIcone } from "./icone";
import { PNG_AGX } from "./icone-agx-assets";
import type { MarcaDeSaida } from "./saida";

export const TAMANHOS_DO_ICONE = [16, 32, 48, 64, 192, 512] as const;
export type TamanhoDoIcone = keyof typeof PNG_AGX.light;
export const CACHE_DO_ICONE = {
  "cache-control": "public, max-age=60, stale-while-revalidate=600",
};

/** Fallback e instalação Agrelli recebem AGX 03A; marcas de terceiros preservadas. */
export function iconeEhDoProduto(marca: MarcaDeSaida): boolean {
  return (
    identidadeAgrelli(marca.nome, marca.logoUrl) || (marca.origens.nome === "padrao" &&
    marcaEhADoProduto({ name: marca.nome, logoUrl: marca.logoUrl }))
  );
}

export function nomeDaMetadata(marca: MarcaDeSaida): string {
  return iconeEhDoProduto(marca) ? "AGX Media" : marca.nome;
}

/** Nunca busca logoUrl: a saída personalizada continua inicial/cor do resolvedor. */
export function renderizarIcone(marca: MarcaDeSaida, tamanho: TamanhoDoIcone, tema: "light" | "dark" = "light"): Response {
  const produto = iconeEhDoProduto(marca);
  if (produto) {
    const bytes = Uint8Array.from(Buffer.from(PNG_AGX[tema][tamanho], "base64"));
    return new Response(bytes, { headers: { "content-type": "image/png", ...CACHE_DO_ICONE } });
  }
  const letra = letraDoIcone(marca.nome);
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: marca.accent,
        color: marca.accentFg,
        fontSize: Math.round(tamanho * 0.62),
        borderRadius: 0,
      }}
    >
      {letra ?? ""}
    </div>,
    { width: tamanho, height: tamanho, headers: CACHE_DO_ICONE },
  );
}
