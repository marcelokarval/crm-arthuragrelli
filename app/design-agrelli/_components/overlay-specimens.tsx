"use client";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogTrigger,
  DialogContent,
  DialogTitle,
  DialogDescription,
  DialogClose,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogTrigger,
  AlertDialogContent,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogAction,
  AlertDialogCancel,
} from "@/components/ui/alert-dialog";
import {
  Sheet,
  SheetTrigger,
  SheetContent,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet";
import { Popover, PopoverTrigger, PopoverContent } from "@/components/ui/popover";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuLabel,
} from "@/components/ui/dropdown-menu";
import { Tooltip, TooltipTrigger, TooltipContent, TooltipProvider } from "@/components/ui/tooltip";
import { useT } from "@/hooks/i18n/useT";
import { Specimen } from "./specimen";

export function OverlaySpecimens({
  theme,
  fontClass,
}: {
  theme: "light" | "dark";
  fontClass: string;
}) {
  const t = useT();
  const [result, setResult] = useState("");
  const scope = { className: `ag-review ${fontClass}`, "data-theme": theme };
  return (
    <section id="sobreposicoes" className="review-section">
      <div className="review-section-heading">
        <div>
          <p className="review-eyebrow">03 / {t("Interações")}</p>
          <h2>{t("Menus, painéis e feedback")}</h2>
        </div>
      </div>
      <div className="review-grid">
        <Specimen title={t("Dialog e confirmação")} source="ui/dialog + alert-dialog">
          <div className="review-flex">
            <Dialog>
              <DialogTrigger asChild>
                <Button variant="secondary">{t("Abrir dialog")}</Button>
              </DialogTrigger>
              <DialogContent {...scope}>
                <DialogTitle>{t("Revisão do componente")}</DialogTitle>
                <DialogDescription>
                  {t("Exemplo local. Escape fecha e devolve o foco ao botão.")}
                </DialogDescription>
                <DialogClose asChild>
                  <Button>{t("Concluir revisão")}</Button>
                </DialogClose>
              </DialogContent>
            </Dialog>
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="secondary">{t("Abrir confirmação")}</Button>
              </AlertDialogTrigger>
              <AlertDialogContent {...scope}>
                <AlertDialogTitle>{t("Confirmar demonstração?")}</AlertDialogTitle>
                <AlertDialogDescription>
                  {t("Esta ação só altera a mensagem desta vitrine.")}
                </AlertDialogDescription>
                <AlertDialogFooter>
                  <AlertDialogCancel>{t("Cancelar")}</AlertDialogCancel>
                  <AlertDialogAction
                    onClick={() =>
                      setResult(t("Demonstração confirmada. Nenhum dado do CRM foi alterado."))
                    }
                  >
                    {t("Confirmar")}
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>
          <p role="status">{result}</p>
        </Specimen>
        <Specimen title={t("Ficha lateral")} source="ui/sheet">
          <Sheet>
            <SheetTrigger asChild>
              <Button variant="secondary">{t("Abrir painel lateral")}</Button>
            </SheetTrigger>
            <SheetContent {...scope}>
              <SheetTitle>{t("Ficha de exemplo")}</SheetTitle>
              <SheetDescription>
                {t("Dados sintéticos para avaliar a composição.")}
              </SheetDescription>
              <dl className="review-detail">
                <dt>{t("Nome")}</dt>
                <dd>{t("Contato exemplo")}</dd>
                <dt>{t("Origem")}</dt>
                <dd>—</dd>
                <dt>{t("Observação")}</dt>
                <dd>{t("Painel responsivo com rolagem própria.")}</dd>
              </dl>
            </SheetContent>
          </Sheet>
        </Specimen>
        <Specimen title={t("Menu e popover")} source="ui/dropdown-menu + popover">
          <div className="review-flex">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="secondary">{t("Abrir menu")}</Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent {...scope}>
                <DropdownMenuLabel>{t("Ações do exemplo")}</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem onSelect={() => setResult(t("Renomear selecionado no exemplo."))}>
                  {t("Renomear")}
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={() => setResult(t("Arquivar selecionado no exemplo."))}>
                  {t("Arquivar")}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
            <Popover>
              <PopoverTrigger asChild>
                <Button variant="secondary">{t("Abrir popover")}</Button>
              </PopoverTrigger>
              <PopoverContent {...scope}>
                <strong>{t("Contexto rápido")}</strong>
                <p>{t("Superfície real do projeto, com tema herdado da vitrine.")}</p>
              </PopoverContent>
            </Popover>
          </div>
        </Specimen>
        <Specimen title={t("Tooltip e notificação")} source="ui/tooltip + sonner">
          <div className="review-flex">
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button variant="secondary">{t("Inspecionar tooltip")}</Button>
                </TooltipTrigger>
                <TooltipContent {...scope}>
                  {t("Também aparece ao receber foco pelo teclado")}
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
            <Button
              variant="secondary"
              onClick={() =>
                toast.success(t("Exemplo salvo nesta demonstração"), {
                  action: {
                    label: t("Confirmar"),
                    onClick: () =>
                      setResult(t("Demonstração confirmada. Nenhum dado do CRM foi alterado.")),
                  },
                })
              }
            >
              {t("Mostrar notificação")}
            </Button>
          </div>
        </Specimen>
      </div>
    </section>
  );
}
