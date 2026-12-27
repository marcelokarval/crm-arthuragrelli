import { renderizarIcone } from "@/lib/branding/icone-imagem";
import { marcaDaSaida } from "@/lib/branding/saida";

export const dynamic = "force-dynamic";
export const size = { width: 180, height: 180 } as const;
export const contentType = "image/png";

export default async function AppleIcon() {
  return renderizarIcone(await marcaDaSaida(null), size.width);
}
