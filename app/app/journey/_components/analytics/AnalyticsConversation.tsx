"use client";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Sparkle } from "@/lib/ui/icons";
import {
  ANALYTICS_TURN_LIMITS,
  type AnalyticsAnswer,
  type AnalyticsContextMetadata,
  type AnalyticsEvidenceReference,
} from "@/lib/agent-engine/agent/analytics-contract";
import type { Translate } from "./types";
import { AnalyticsAnswerBlocks } from "./AnalyticsAnswerBlocks";
import { conversationLabels } from "./analytics-context-metadata";
import { useAnalyticsConversation, type ConversationOptions } from "./analytics-conversation";
import { AnalyticsM3Artifacts } from "./AnalyticsM3Artifacts";

export type ConversationEvidence = {
  reference: AnalyticsEvidenceReference;
  answer: AnalyticsAnswer;
  metadata: AnalyticsContextMetadata;
};
type Props = ConversationOptions & {
  t: Translate;
  locale: string;
  onEvidence?: (value: ConversationEvidence) => void;
};
export function AnalyticsConversation(props: Props) {
  const [adapter, setAdapter] = useState({ client: props.client, generation: 0 });
  if (adapter.client !== props.client)
    setAdapter({ client: props.client, generation: adapter.generation + 1 });
  return (
    <AuthorizedConversation
      key={`${JSON.stringify(props.context)}:${adapter.generation}`}
      {...props}
    />
  );
}
function AuthorizedConversation(props: Props) {
  const conversation = useAnalyticsConversation(props);
  const [question, setQuestion] = useState("");
  const { t } = props;
  const history = conversation.history;
  const labels = history
    ? conversationLabels(
        history.context_metadata,
        history.turns.flatMap((turn) => turn.answer.cited_results),
      )
    : {};
  const busy = conversation.status === "busy" || conversation.status === "loading";
  const ready = conversation.status === "ready";
  const blocked = conversation.status === "forbidden" || conversation.status === "run_expired";
  return (
    <section
      className="min-w-0 rounded-lg border border-border bg-surface p-4"
      aria-label={t("Explorar com IA")}
      aria-busy={busy}
    >
      <h2 className="flex items-center gap-2 text-base font-semibold">
        <Sparkle aria-hidden size={16} />
        {t("Explorar com IA")}
      </h2>
      <p className="mt-2 text-sm text-text-muted">
        {t("Conversa livre sobre este recorte, complementar ao canvas e às perguntas padrão.")}
      </p>
      {props.selectedView && (
        <p className="mt-2 text-sm text-text-muted">
          {t("Visão selecionada")}: {props.selectedView.name} · {t("Revisão")} {props.selectedView.selection.base_revision}
        </p>
      )}
      {conversation.status === "loading" && (
        <p role="status">{t("Revalidando acesso ao histórico desta análise.")}</p>
      )}
      {history && (
        <div aria-live="polite" className="mt-3 space-y-3">
          {history.turns.map((turn, index) => (
            <details
              open={index === history.turns.length - 1}
              key={turn.answer.turn_id}
              className="min-w-0 space-y-2 border-b border-border pb-3"
            >
              <summary className="cursor-pointer text-sm font-medium break-words whitespace-pre-wrap">
                {turn.question}
              </summary>
              <AnalyticsAnswerBlocks
                answer={turn.answer}
                labels={{}}
                labelsByRun={labels}
                locale={props.locale}
                t={t}
                onEvidence={
                  props.onEvidence && ready && !conversation.pending
                    ? (reference) =>
                        props.onEvidence?.({
                          reference,
                          answer: turn.answer,
                          metadata: history.context_metadata,
                        })
                    : undefined
                }
              />
            </details>
          ))}
        </div>
      )}
      {conversation.m3 && <AnalyticsM3Artifacts envelope={conversation.m3} t={t} />}
      {conversation.status === "busy" && (
        <p role="status" className="mt-3 text-sm">
          {t("Preparando resposta para esta pergunta.")}
        </p>
      )}
      {conversation.error && (
        <p role="alert" className="mt-3 text-sm">
          {t(
            conversation.status === "forbidden"
              ? "Sem acesso a esta análise."
              : conversation.status === "run_expired"
                ? "Uma análise desta conversa expirou. O histórico completo foi ocultado."
                : conversation.status === "uncertain"
                  ? "Não foi possível confirmar a reserva da pergunta. Reabra o histórico antes de iniciar outra tentativa; a reserva anterior pode continuar contando no limite."
                  : conversation.status === "conflict"
                    ? "A conversa foi alterada. Reabra o histórico antes de continuar."
                    : conversation.error === "provider_failure"
                      ? "A IA está indisponível agora. O histórico autorizado permanece disponível."
                      : conversation.error === "limit_exceeded"
                        ? "O limite desta conversa foi atingido. Inicie uma nova análise para continuar."
                        : conversation.error === "content_rejected"
                          ? "Revise a pergunta para remover informações sensíveis antes de continuar."
                          : "Não foi possível concluir a pergunta. Você pode tentar novamente com a mesma pergunta.",
          )}
        </p>
      )}
      {!blocked &&
        !busy &&
        (conversation.status === "uncertain" ||
          conversation.status === "conflict" ||
          conversation.status === "unavailable") && (
          <Button
            type="button"
            variant="secondary"
            className="mt-3"
            onClick={() => {
              void conversation.reload();
            }}
          >
            {t("Reabrir histórico")}
          </Button>
        )}
      {ready && conversation.pending && (
        <Button
          type="button"
          variant="secondary"
          className="mt-3"
          onClick={() => {
            void conversation.retry();
          }}
        >
          {t("Tentar novamente a mesma pergunta")}
        </Button>
      )}
      {ready && conversation.pending && (
        <Button
          type="button"
          variant="ghost"
          className="mt-3"
          onClick={() => {
            void conversation.reload();
          }}
        >
          {t("Reabrir histórico antes de outra pergunta")}
        </Button>
      )}
      {!blocked && (
        <form
          className="mt-3 space-y-2"
          onSubmit={(event) => {
            event.preventDefault();
            void conversation.send(question).then((sent) => {
              if (sent) setQuestion("");
            });
          }}
        >
          <label className="block text-sm">
            {t("Pergunte sobre a análise")}
            <Textarea
              className="mt-1"
              value={question}
              maxLength={ANALYTICS_TURN_LIMITS.question}
              disabled={!ready || Boolean(conversation.pending)}
              onChange={(event) => setQuestion(event.target.value)}
            />
          </label>
          <Button
            type="submit"
            disabled={!ready || Boolean(conversation.pending) || !question.trim()}
          >
            {t("Enviar pergunta")}
          </Button>
        </form>
      )}
    </section>
  );
}
