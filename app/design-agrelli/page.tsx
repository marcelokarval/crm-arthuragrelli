import type { Metadata } from "next";
import { inter } from "@/lib/ui/fonts";
import { ReviewStudio } from "./_components/review-studio";
import { PlatformSpecimen } from "./_components/platform-specimen";
import "./studio.css";
import "../admin/platform-analytic.css";

export const metadata: Metadata = {
  title: "AGX Media — laboratório visual",
  description: "Referências, componentes e estados da identidade Analítica.",
  robots: { index: false, follow: false },
};

export default async function DesignAgrelliPage({
  searchParams,
}: {
  searchParams: Promise<{ surface?: string }>;
}) {
  const { surface } = await searchParams;
  if (surface === "platform") return <PlatformSpecimen />;
  return <ReviewStudio fontClass={inter.variable} />;
}
