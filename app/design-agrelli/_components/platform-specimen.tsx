"use client";

import Link from "next/link";
import { AdminShell } from "@/components/admin/AdminShell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useT } from "@/hooks/i18n/useT";

/** Shell real com conteúdo estático declarado. Sem hooks de plataforma, APIs,
 * permissões simuladas ou registros de outras organizações. */
export function PlatformSpecimen() {
  const t = useT();
  return (
    <div data-synthetic-platform>
      <AdminShell
        userEmail="operador@example.invalid"
        brand={{ name: "AGX Media", initial: "A", logoUrl: null, usarMarcaPadrao: true }}
      >
        <div className="space-y-6">
          <header>
            <h1 className="text-2xl font-semibold tracking-tight">{t("Admin Plataforma")}</h1>
            <p className="mt-1 text-sm text-text-muted">{t("Dados sintéticos")}</p>
          </header>
          <Card>
            <CardHeader><CardTitle>{t("Revisão visual")}</CardTitle></CardHeader>
            <CardContent>
              <p>{t("Exemplo visual sem dados pessoais ou conexão com o CRM.")}</p>
              <p className="mt-3 text-text-muted">{t("Somente nesta página. Nenhuma mensagem é enviada.")}</p>
            </CardContent>
          </Card>
          <Button asChild variant="outline"><Link href="/design-agrelli">{t("Voltar")}</Link></Button>
        </div>
      </AdminShell>
    </div>
  );
}
