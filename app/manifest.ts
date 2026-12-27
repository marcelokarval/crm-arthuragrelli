import type { MetadataRoute } from "next";

import { marcaDaSaida } from "@/lib/branding/saida";
import { nomeDaMetadata } from "@/lib/branding/icone-imagem";

export const dynamic = "force-dynamic";

export default async function manifest(): Promise<MetadataRoute.Manifest> {
  const marca = await marcaDaSaida(null);
  return {
    name: nomeDaMetadata(marca),
    short_name: nomeDaMetadata(marca),
    display: "standalone",
    start_url: "/app",
    scope: "/",
    icons: [
      { src: "/brand-icon/192", sizes: "192x192", type: "image/png" },
      { src: "/brand-icon/512", sizes: "512x512", type: "image/png" },
    ],
  };
}
