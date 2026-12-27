"use client";

import { useState } from "react";
import { InboxFrame } from "@/components/inbox/InboxFrame";
import { InboxFiltersView, type InboxFiltersValue } from "@/components/inbox/InboxFiltersView";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { useTheme } from "@/lib/theme";
import { useT } from "@/hooks/i18n/useT";

type FixtureState = "data" | "loading" | "missing" | "readonly";

/** Mesmo frame operacional, slots exclusivamente sintéticos. Nenhum hook do
 * Inbox, AuthProvider, request, persistência ou mutação comercial é importado. */
export function InboxSpecimen({ fontClass = "" }: { fontClass?: string }) {
  const t = useT();
  const { resolvedTheme } = useTheme();
  const [selected, setSelected] = useState(true);
  const [state, setState] = useState<FixtureState>("data");
  const [draft, setDraft] = useState("");
  const [filters, setFilters] = useState<InboxFiltersValue>({ tab: "unassigned", search: "", onlyUnread: false });
  const [width, setWidth] = useState("100%");
  const context = <aside className="h-full overflow-y-auto border-l p-4">
    <h3 className="font-semibold">{t("Ficha sintética")}</h3>
    <p className="mt-2 text-sm">{t("Exemplo visual sem dados pessoais ou conexão com o CRM.")}</p>
    {Array.from({ length: 12 }, (_, index) => <p key={index} className="my-4 border-b pb-4 text-sm">{t("Contexto demonstrativo")} {index + 1}</p>)}
  </aside>;
  const hasData = state === "data" || state === "readonly";
  return (
    <section id="inbox-frame" className="review-section">
      <div className="review-section-heading"><div>
        <p className="review-eyebrow">07 / Inbox</p>
        <h2>{t("Geometria real do Inbox, conteúdo sintético")}</h2>
      </div></div>
      <p className="text-sm">{t("Este exemplo prova a composição e a rolagem. Não executa leitura de conversas, realtime ou envio de mensagens.")}</p>
      <div className="my-4 flex flex-wrap gap-4">
        <label className="flex items-center gap-2 text-sm">{t("Área disponível")}
          <select aria-label={t("Área disponível do exemplo")} value={width} onChange={(event) => setWidth(event.target.value)} className="min-h-11 rounded-sm border bg-background px-2">
            <option value="100%">{t("Toda a largura")}</option>
            {[640, 680, 1000, 1200].map((value) => <option key={value} value={`${value}px`}>{value}px</option>)}
          </select>
        </label>
        <label className="flex items-center gap-2 text-sm">{t("Estado sintético")}
          <select aria-label={t("Estado do exemplo de Inbox")} value={state} onChange={(event) => setState(event.target.value as FixtureState)} className="min-h-11 rounded-sm border bg-background px-2">
            <option value="data">{t("Dados sintéticos")}</option>
            <option value="loading">{t("Carregando")}</option>
            <option value="missing">{t("Sem acesso")}</option>
            <option value="readonly">{t("Somente leitura")}</option>
          </select>
        </label>
      </div>
      <div data-testid="inbox-specimen" className={`ag-review ${fontClass}`} data-theme={resolvedTheme} style={{ width, maxWidth: "100%", height: 560 }}>
        <InboxFrame selected={selected} data-realtime-status="synthetic"
          filters={<InboxFiltersView value={filters} onChange={setFilters}
            activeOrg={{ role: "manager", visibility_mode: "all" }}
            counts={{ fila: 3, automatico: 2, unassigned: 3, mine: 1, all: 6 }} />}
          list={<>
            <div className="shrink-0 border-b p-3 text-sm font-semibold">{t("Conversas sintéticas")}</div>
            <div data-ui="inbox-list-scroller" className="min-h-0 flex-1 overflow-y-auto">
              {Array.from({ length: 14 }, (_, index) => <button key={index} type="button" data-ui="inbox-list-item" className="block w-full border-b px-3 py-3 text-left" onClick={() => setSelected(true)}>
                <span className="block text-sm font-medium">{t("Conversa sintética")} {index + 1}</span>
                <span className="text-xs text-muted-foreground">{t("Prévia demonstrativa, sem pessoa real")}</span>
              </button>)}
            </div>
          </>}
          toolbar={<>
            <Button data-inbox="back" variant="ghost" onClick={() => setSelected(false)}>{t("Conversas")}</Button>
            <div className="flex-1" />
            {hasData && <Sheet>
              <SheetTrigger asChild><Button data-inbox="context-trigger" variant="ghost">{t("Ficha")}</Button></SheetTrigger>
              <SheetContent className={`inbox-context-sheet ag-review ${fontClass}`} data-theme={resolvedTheme}>
                <SheetTitle className="sr-only">{t("Ficha sintética")}</SheetTitle>
                {context}
              </SheetContent>
            </Sheet>}
          </>}
          conversation={!selected ? <p className="m-auto p-4 text-sm">{t("Selecione uma conversa")}</p> : hasData ? <>
            <div data-ui="inbox-conversation-header" className="shrink-0 border-b p-4 font-semibold">{t("Conversa sintética")}</div>
            <div data-ui="inbox-thread-scroller" tabIndex={0} role="region" aria-label={t("Histórico")} className="min-h-0 flex-1 overflow-y-auto p-4">
              {Array.from({ length: 20 }, (_, index) => <p key={index} className="my-4 rounded-sm border p-3 text-sm">{t("Mensagem demonstrativa")} {index + 1}</p>)}
            </div>
            <div className="inbox-composer border-t p-3">
              <label className="mb-1 block text-xs" htmlFor="inbox-fixture-draft">{t("Rascunho sintético — envio indisponível")}</label>
              <textarea id="inbox-fixture-draft" className="w-full resize-none rounded-sm border bg-background p-2 text-sm" value={draft} onChange={(event) => setDraft(event.target.value)} disabled={state === "readonly"} />
            </div>
          </> : <p className="m-auto p-4 text-center text-sm">{state === "loading" ? t("Carregando conversa sintética…") : t("Conversa não encontrada ou fora do seu acesso.")}</p>}
          context={selected && hasData ? context : <p className="p-4 text-sm">{t("Selecione uma conversa")}</p>}
        />
      </div>
    </section>
  );
}
