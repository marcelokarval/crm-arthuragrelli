"use client";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Checkbox } from "@/components/ui/checkbox";
import { Plus } from "@/lib/ui/icons";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui/select";
import { useT } from "@/hooks/i18n/useT";
import { Specimen } from "./specimen";

export function ControlSpecimens({
  theme,
  fontClass,
}: {
  theme: "light" | "dark";
  fontClass: string;
}) {
  const t = useT();
  const tabValues = ["fila", "minhas", "fechadas"];
  const [notice, setNotice] = useState("");
  const [enabled, setEnabled] = useState(true);
  const [checked, setChecked] = useState(true);
  const [busy, setBusy] = useState(false);
  return (
    <section id="controles" className="review-section">
      <div className="review-section-heading">
        <div>
          <p className="review-eyebrow">02 / {t("Componentes reais")}</p>
          <h2>{t("Controles que você pode testar")}</h2>
        </div>
      </div>
      <p className="review-muted">
        {t(
          "Imports de components/ui, com os tokens Analíticos restritos a esta vitrine. Interações locais, sem gravação no CRM.",
        )}
      </p>
      <div className="review-grid">
        <Specimen title={t("Botões / variantes")} source="ui/button">
          <div className="review-flex">
            {(["primary", "secondary", "ghost", "outline", "link", "destructive"] as const).map(
              (v) => (
                <Button
                  variant={v}
                  key={v}
                  onClick={() => setNotice(t("Variante acionada:") + " " + v)}
                >
                  {v}
                </Button>
              ),
            )}
          </div>
          <p role="status">{notice || t("Acione uma variante para experimentar.")}</p>
        </Specimen>
        <Specimen title={t("Botões / estados e tamanhos")} source="ui/button">
          <div className="review-flex">
            <Button size="sm">{t("Compacto")}</Button>
            <Button>{t("Padrão")}</Button>
            <Button size="lg">{t("Grande")}</Button>
            <Button disabled>{t("Desabilitado")}</Button>
            <Button size="icon" aria-label={t("Acionar botão de ícone")}
              onClick={() => setNotice(t("Botão de ícone acionado."))}>
              <Plus size={16} weight="regular" aria-hidden />
            </Button>
          </div>
          <p className="review-muted">
            {t("Use Tab para inspecionar o foco; passe o cursor para ver hover.")}
          </p>
        </Specimen>
        <Specimen title={t("Progresso independente")} source="ui/button + checkbox">
          <div className="review-flex">
            <Button disabled={busy} aria-busy={busy} onClick={() => setBusy(true)}>
              <span className={`review-spinner${busy ? "" : " review-spinner-idle"}`} aria-hidden />
              {t("Simular salvamento")}
            </Button>
            <Label className="review-checkbox-label" htmlFor="example-busy">
              <Checkbox id="example-busy" checked={busy}
                onChange={(event) => setBusy(event.currentTarget.checked)} />
              {t("Simular estado ocupado")}
            </Label>
          </div>
          <p role="status">{busy ? t("Simulação em andamento; desmarque para encerrar.") : t("Simulação pronta. Nenhum dado é gravado.")}</p>
        </Specimen>
        <Specimen title={t("Campos e validação")} source="ui/input + label + textarea">
          <div className="review-fields">
            <Label htmlFor="example-name">{t("Nome do exemplo")}</Label>
            <Input id="example-name" placeholder={t("Digite aqui")} />
            <Label htmlFor="example-error">{t("Campo com erro")}</Label>
            <Input
              id="example-error"
              aria-invalid="true"
              aria-describedby="example-error-help"
              className="review-invalid"
            />
            <p id="example-error-help" className="review-error">
              {t("Campo obrigatório")}
            </p>
            <Label htmlFor="example-note">{t("Observação")}</Label>
            <Textarea id="example-note" placeholder={t("Texto longo de exemplo")} />
            <Input aria-label={t("Campo somente leitura")} readOnly value={t("Somente leitura")} />
            <Input aria-label={t("Campo desabilitado")} disabled value={t("Desabilitado")} />
            <Textarea aria-label={`${t("Observação")} · ${t("Desabilitado")}`} disabled value={t("Desabilitado")} />
          </div>
        </Specimen>
        <Specimen title={t("Seleção e preferência")} source="ui/select + switch + checkbox">
          <div className="review-fields">
            <Label htmlFor="example-select">{t("Visibilidade do exemplo")}</Label>
            <Select defaultValue="all">
              <SelectTrigger id="example-select">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className={`ag-review ${fontClass}`} data-theme={theme}>
                <SelectItem value="all">{t("Todos")}</SelectItem>
                <SelectItem value="mine">{t("Meus itens")}</SelectItem>
                <SelectItem value="archived">{t("Arquivados")}</SelectItem>
              </SelectContent>
            </Select>
            <div className="review-flex">
              <Switch id="example-switch" checked={enabled} onCheckedChange={setEnabled} />
              <Label htmlFor="example-switch">{t("Notificações do exemplo")}</Label>
            </div>
            <p aria-live="polite">{enabled ? t("Ativado") : t("Desativado")}</p>
            <div className="review-flex">
              <Switch id="example-switch-disabled" checked disabled />
              <Label htmlFor="example-switch-disabled">{t("Desabilitado")}</Label>
            </div>
            <Select disabled defaultValue="disabled">
              <SelectTrigger aria-label={`${t("Visibilidade do exemplo")} · ${t("Desabilitado")}`}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent className={`ag-review ${fontClass}`} data-theme={theme}>
                <SelectItem value="disabled">{t("Desabilitado")}</SelectItem>
              </SelectContent>
            </Select>
            <Label className="review-checkbox-label" htmlFor="example-checkbox">
              <Checkbox id="example-checkbox" name="example-preference" checked={checked}
                onChange={(event) => setChecked(event.currentTarget.checked)} />
              {t("Preferência local do exemplo")}
            </Label>
            <p role="status">{checked ? t("Preferência marcada") : t("Preferência desmarcada")}</p>
            <Label className="review-checkbox-label" htmlFor="example-checkbox-disabled">
              <Checkbox id="example-checkbox-disabled" disabled />
              {t("Preferência indisponível")}
            </Label>
          </div>
        </Specimen>
        <Specimen title={t("Abas interativas")} source="ui/tabs">
          <Tabs defaultValue="fila">
            <TabsList aria-label={t("Abas de demonstração")}>
              {tabValues.map((v) => (
                <TabsTrigger key={v} value={v}>
                  {t(v === "fila" ? "Fila" : v === "minhas" ? "Minhas" : "Fechadas")}
                </TabsTrigger>
              ))}
            </TabsList>
            <TabsContent value="fila">
              {t("Exemplo de fila: nenhuma conversa aguardando.")}
            </TabsContent>
            <TabsContent value="minhas">{t("Exemplo de conversas atribuídas a você.")}</TabsContent>
            <TabsContent value="fechadas">{t("Exemplo de histórico de conversas.")}</TabsContent>
          </Tabs>
        </Specimen>
        <Specimen title={t("Badges semânticos")} source="ui/badge">
          <div className="review-flex">
            {(["default", "neutral", "info", "success", "warning", "error"] as const).map((v) => (
              <Badge key={v} variant={v}>
                {t(
                  {
                    default: "Selecionado",
                    neutral: "Neutro",
                    info: "Informação",
                    success: "Sucesso",
                    warning: "Atenção",
                    error: "Erro",
                  }[v],
                )}
              </Badge>
            ))}
          </div>
        </Specimen>
      </div>
    </section>
  );
}
