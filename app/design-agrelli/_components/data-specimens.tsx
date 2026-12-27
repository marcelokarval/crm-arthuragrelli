"use client";
import { EmptyState } from "@/components/empty/EmptyState";
import { InboxFiltersView, type InboxFiltersValue } from "@/components/inbox/InboxFiltersView";
import { ChatCircle } from "@/lib/ui/icons";
import { useState } from "react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter,
} from "@/components/ui/card";
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
  TableCaption,
} from "@/components/ui/table";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { useT } from "@/hooks/i18n/useT";
import { Specimen } from "./specimen";

export function DataSpecimens() {
  const t = useT();
  const exampleItems = [
    t("Item exemplo"),
    t("Item teste"),
    t("Um título extenso para avaliar quebra de linha e legibilidade"),
  ];
  const [selected, setSelected] = useState(0);
  const [draft, setDraft] = useState("");
  const [message, setMessage] = useState("");
  const [filters, setFilters] = useState<InboxFiltersValue>({ tab: "unassigned", search: "", onlyUnread: false });
  const [state, setState] = useState("empty");
  return (
    <section id="dados" className="review-section">
      <div className="review-section-heading">
        <div>
          <p className="review-eyebrow">04 / {t("Composição")}</p>
          <h2>{t("Conteúdo, densidade e estados")}</h2>
        </div>
        <Badge variant="neutral">{t("Dados sintéticos")}</Badge>
      </div>
      <div className="review-grid">
        <Specimen title={t("Card e hierarquia")} source="ui/card">
          <Card>
            <CardHeader>
              <CardTitle>{t("Revisão visual")}</CardTitle>
              <CardDescription>
                {t("Um componente real, composto com título, descrição e ação.")}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <strong className="review-number">03</strong>
              <p>{t("Pranchas exploded aprovadas.")}</p>
            </CardContent>
            <CardFooter>
              <Button asChild variant="secondary">
                <a href="#referencias">{t("Ver referências")}</a>
              </Button>
            </CardFooter>
          </Card>
        </Specimen>
        <Specimen title={t("Tabela e status")} source="ui/table + badge">
          <Table>
            <TableCaption>{t("Exemplos locais; não são registros do CRM.")}</TableCaption>
            <TableHeader>
              <TableRow>
                <TableHead>{t("Item")}</TableHead>
                <TableHead>{t("Quantidade")}</TableHead>
                <TableHead>{t("Situação")}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {exampleItems.map((name, i) => (
                <TableRow key={name}>
                  <TableCell>{name}</TableCell>
                  <TableCell className="tabular-nums">{i + 2}</TableCell>
                  <TableCell>
                    <Badge variant={i === 1 ? "success" : "neutral"}>
                      {i === 1 ? t("Concluído") : t("Pendente")}
                    </Badge>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Specimen>
        <Specimen title={t("Lista, avatar e rolagem")} source="ui/avatar + scroll-area + separator">
          <ScrollArea className="h-64">
            <div className="review-conversation-list">
              {Array.from({ length: 8 }, (_, i) => (
                <div key={i}>
                  <button
                    className="review-list-item"
                    aria-pressed={selected === i}
                    onClick={() => setSelected(i)}
                  >
                    <Avatar>
                      <AvatarFallback>{String(i + 1).padStart(2, "0")}</AvatarFallback>
                    </Avatar>
                    <span>
                      <strong>
                        {t("Contato exemplo")} {i + 1}
                      </strong>
                      <small>{t("Mensagem sintética para avaliar a lista.")}</small>
                    </span>
                    <span>14:30</span>
                  </button>
                  <Separator />
                </div>
              ))}
            </div>
          </ScrollArea>
        </Specimen>
        <Specimen
          title={t("Conversa e composer")}
          source="Composição demonstrativa · ui/textarea + button"
        >
          <div className="review-chat">
            <strong>
              {t("Contato exemplo")} {selected + 1}
            </strong>
            <p className="review-bubble">{t("Mensagem de exemplo para avaliar a leitura.")}</p>
            <p className="review-bubble review-outgoing">{t("Resposta de exemplo.")}</p>
            {message && (
              <p className="review-bubble review-outgoing" role="status">
                {message}
              </p>
            )}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                setMessage(draft);
                setDraft("");
              }}
            >
              <Textarea
                aria-label={t("Mensagem de demonstração")}
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder={t("Escreva um exemplo…")}
              />
              <Button type="submit" disabled={!draft.trim()}>
                {t("Simular envio")}
              </Button>
            </form>
            <small>{t("Somente nesta página. Nenhuma mensagem é enviada.")}</small>
          </div>
        </Specimen>
        <Specimen
          title={t("Vazio, carregando e erro")}
          source="empty/EmptyState + ui/skeleton"
        >
          <div className="review-flex">
            {["empty", "loading", "error"].map((v) => (
              <Button
                key={v}
                variant={state === v ? "primary" : "secondary"}
                size="sm"
                onClick={() => setState(v)}
              >
                {t(v === "empty" ? "Vazio" : v === "loading" ? "Carregando" : "Erro")}
              </Button>
            ))}
          </div>
          <div className="review-empty" aria-live="polite">
            {state === "loading" ? (
              <div aria-busy="true" className="review-fields">
                <Skeleton className="h-5 w-2/3" />
                <Skeleton className="h-5 w-full" />
                <Skeleton className="h-5 w-1/2" />
              </div>
            ) : state === "error" ? (
              <EmptyState icon={ChatCircle} headline="Não foi possível carregar"
                subcopy="Erro simulado para revisar o feedback."
                primary={{ label: t("Tentar novamente"), onClick: () => setState("empty") }} />
            ) : (
              <EmptyState icon={ChatCircle} headline="Nenhuma conversa por aqui"
                subcopy="As novas conversas aparecerão quando chegarem." />
            )}
          </div>
        </Specimen>
        <Specimen title={t("Buscar conversas")} source="inbox/InboxFiltersView">
          <InboxFiltersView value={filters} onChange={setFilters}
            activeOrg={{ role: "agent", visibility_mode: "all" }}
            counts={{ fila: 3, automatico: 2, unassigned: 3, mine: 1, all: 6 }}
            tagVocabulary={["Exemplo", "Teste"]} />
        </Specimen>
        <Specimen title={t("Bloqueio e contexto técnico")} source="Composição demonstrativa">
          <div className="review-warning" role="note">
            {t("Envio indisponível — exemplo de estado bloqueado.")}
          </div>
          <Textarea
            disabled
            aria-label={t("Composer bloqueado")}
            placeholder={t("Não é possível enviar neste estado")}
          />
          <Separator className="my-4" />
          <strong>{t("Observações de página")}</strong>
          <p>{t("Amostra incompleta — métricas indisponíveis.")}</p>
          <p className="review-muted">{t("Contexto técnico não identifica uma pessoa ou lead.")}</p>
        </Specimen>
      </div>
    </section>
  );
}
