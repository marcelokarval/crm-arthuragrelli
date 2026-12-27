import { renderizarIcone } from "@/lib/branding/icone-imagem";
import { marcaDaSaida } from "@/lib/branding/saida";

// Metadata de instalação: dinâmica inclusive na imagem distribuída self-host.
export const dynamic = "force-dynamic";
export const size = { width: 64, height: 64 } as const;
export const contentType = "image/png";

/** Mantém /icon como entrada 64px compatível; tamanhos reais em /brand-icon/[size]. */
export default async function Icon() {
  return renderizarIcone(await marcaDaSaida(null), size.width);
}
