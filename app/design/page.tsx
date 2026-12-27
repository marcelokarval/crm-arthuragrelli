import { redirect } from "next/navigation";

/** Entrada anterior do catálogo; a vitrine Analítica é a única entrada vigente. */
export default function DesignShowcasePage() {
  redirect("/design-agrelli");
}
