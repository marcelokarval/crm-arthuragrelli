"use client";

import { useCallback } from "react";
import { traduzir } from "@/lib/i18n/dicionario";
import type { Idioma } from "@/lib/i18n/idiomas";
import { AnalyticsWorkspace } from "./AnalyticsWorkspace";

type Props = {
  organizationId: string;
  actorId: string;
  locale: Idioma;
};

/** A borda servidor/cliente carrega somente o namespace e o idioma resolvidos. */
export function AnalyticsWorkspaceClient({ organizationId, actorId, locale }: Props) {
  const t = useCallback((text: string) => traduzir(text, locale), [locale]);
  return (
    <AnalyticsWorkspace organizationId={organizationId} actorId={actorId} locale={locale} t={t} />
  );
}
