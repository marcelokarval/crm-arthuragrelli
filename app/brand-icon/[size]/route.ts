import { renderizarIcone, TAMANHOS_DO_ICONE } from "@/lib/branding/icone-imagem";
import { marcaDaSaida } from "@/lib/branding/saida";

export const dynamic = "force-dynamic";

/** Enumerado: não permite alocar imagens de dimensões controladas pelo visitante. */
export async function GET(_request: Request, { params }: { params: Promise<{ size: string }> }) {
  const { size } = await params;
  const tamanho = TAMANHOS_DO_ICONE.find((valor) => String(valor) === size);
  if (tamanho === undefined) return new Response(null, { status: 404 });
  return renderizarIcone(await marcaDaSaida(null), tamanho, new URL(_request.url).searchParams.get("theme") === "dark" ? "dark" : "light");
}
