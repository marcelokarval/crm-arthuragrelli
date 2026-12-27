import type { HTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * QUAL COLUNA APARECE NO CELULAR — as duas saem da MESMA pergunta.
 *
 * Abaixo do `md` só cabe uma coluna por vez, então a lista e a conversa se
 * alternam. O defeito que esta função existe para tornar impossível é as duas
 * decidirem por dados DIFERENTES: a lista somia com `selectedId` (o id) e a
 * conversa aparecia com `selectedConversation` (o objeto já carregado). Entre
 * uma coisa e a outra existe uma janela em que nenhuma das duas aparece — e
 * essa janela tem dois casos reais no telefone:
 *
 *   1. o deep-link `/inbox/<id>`, enquanto a busca única ainda responde;
 *   2. a conversa fora do acesso, que é estado PERMANENTE — e cuja mensagem
 *      ("Conversa não encontrada") ficava escondida junto, deixando o dono
 *      numa tela branca sem nem o botão de voltar.
 *
 * Com uma pergunta só, "as duas escondidas" deixa de ser representável.
 * `md:flex` em ambas: no desktop as duas colunas convivem e a regra não vale.
 */
export function colunasDoCelular(temSelecao: boolean): { lista: string; conversa: string } {
  return {
    lista: temSelecao ? "hidden md:flex" : "flex",
    conversa: temSelecao ? "flex" : "hidden md:flex",
  };
}

interface InboxFrameProps extends Omit<HTMLAttributes<HTMLDivElement>, "children"> {
  selected: boolean;
  filters?: ReactNode;
  list: ReactNode;
  conversation: ReactNode;
  toolbar?: ReactNode;
  context: ReactNode;
  children?: ReactNode;
}

/** Geometria compartilhada pelo Inbox e pela prova sintética. Nenhum dado,
 * seleção, efeito ou transporte pertence ao frame; os slots mantêm identidade
 * entre alterações de tema, sidebar e largura. O CSS legado segue como piso. */
export function InboxFrame({ selected, filters, list, conversation, toolbar, context, children, className, ...gridAttributes }: InboxFrameProps) {
  const columns = colunasDoCelular(selected);
  const hasFilters = filters != null;
  return (
    <div data-ui="inbox-container" className="contents">
      <div
        {...gridAttributes}
        data-ui="inbox-grid"
        data-selected={selected}
        data-has-filters={hasFilters}
        className={cn("grid h-[calc(100dvh-3.5rem-2*var(--space-6))] w-full grid-cols-1 md:grid-cols-[300px_1fr] xl:grid-cols-[272px_1fr_296px] 2xl:grid-cols-[300px_1fr_320px]",
          hasFilters ? cn("md:grid-rows-[auto_minmax(0,1fr)]", selected ? "grid-rows-[minmax(0,1fr)]" : "grid-rows-[auto_minmax(0,1fr)]") : "grid-rows-[minmax(0,1fr)]", className)}
      >
        {hasFilters && <div data-ui="inbox-filters" className={cn("col-start-1 row-start-1 min-w-0 flex-col border-r border-border", columns.lista)}>{filters}</div>}
        <div data-ui="inbox-list" className={cn("col-start-1 h-full min-h-0 flex-col border-r border-border md:flex", hasFilters ? "row-start-2" : "row-start-1", columns.lista)}>
          {list}
        </div>
        <div data-ui="inbox-conversation" className={cn("col-start-1 row-start-1 h-full min-h-0 flex-col md:col-start-2 md:flex", hasFilters && "md:row-span-2", columns.conversa)}>
          {selected && <div data-ui="inbox-context-toolbar" className="flex items-center gap-1 border-b border-border px-1 py-1 md:hidden">{toolbar}</div>}
          {conversation}
        </div>
        <div data-ui="inbox-context" className={cn("row-start-1 hidden h-full min-h-0 xl:col-start-3 xl:block", hasFilters && "row-span-2")}>{context}</div>
        {children}
      </div>
    </div>
  );
}
