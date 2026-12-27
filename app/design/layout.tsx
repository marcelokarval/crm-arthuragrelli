import type { Metadata } from "next";
import { redirect } from "next/navigation";

export const metadata: Metadata = {
  title: "Design — identidade Analítica",
  description: "Entrada anterior do catálogo, consolidado em /design-agrelli.",
  robots: { index: false, follow: false },
};

/** Encerra a árvore anterior antes de renderizar consumidores históricos. */
export default function DesignLayout() {
  redirect("/design-agrelli");
}
