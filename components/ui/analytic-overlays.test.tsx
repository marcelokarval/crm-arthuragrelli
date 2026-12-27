import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, it, vi } from "vitest";
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "./dialog";

import {
  AlertDialog,
  AlertDialogTrigger,
  AlertDialogContent,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogAction,
  AlertDialogCancel,
} from "./alert-dialog";

vi.mock("@/hooks/i18n/useT", () => ({ useT: () => (text: string) => text }));
afterEach(cleanup);

it("leva tema ao conteúdo e scrim do portal e preserva Escape e retorno de foco", async () => {
  const user = userEvent.setup();
  render(
    <Dialog>
      <DialogTrigger>Abrir detalhe</DialogTrigger>
      <DialogContent className="ag-review" data-theme="dark">
        <DialogTitle>Detalhe sintético</DialogTitle>
        <DialogDescription>Demonstração sem dados reais.</DialogDescription>
        <button>Ação interna</button>
      </DialogContent>
    </Dialog>,
  );
  const trigger = screen.getByRole("button", { name: "Abrir detalhe" });
  await user.click(trigger);
  const dialog = screen.getByRole("dialog");
  expect(dialog).toHaveAttribute("data-theme", "dark");
  expect(dialog).toHaveClass("ag-review");
  const scrim = document.querySelector('[data-analytic-overlay="scrim"]');
  expect(scrim).toHaveAttribute("data-theme", "dark");
  expect(scrim).toHaveClass("ag-review");
  // Radix conserva foco dentro do dialog, inclusive quando Tab circula.
  await user.tab();
  await user.tab();
  expect(dialog.contains(document.activeElement)).toBe(true);
  await user.keyboard("{Escape}");
  await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  expect(trigger).toHaveFocus();
});

it("mantém o portal legado sem o marcador de tema analítico", async () => {
  const user = userEvent.setup();
  render(
    <Dialog>
      <DialogTrigger>Abrir legado</DialogTrigger>
      <DialogContent>
        <DialogTitle>Detalhe legado</DialogTitle>
        <DialogDescription>Contrato anterior.</DialogDescription>
      </DialogContent>
    </Dialog>,
  );
  await user.click(screen.getByRole("button", { name: "Abrir legado" }));
  expect(screen.getByRole("dialog")).not.toHaveClass("ag-review");
  expect(document.querySelector('[data-analytic-overlay="scrim"]')).not.toHaveAttribute(
    "data-theme",
  );
});

it("ações do AlertDialog consomem o contrato de Button e conservam cancelar/confirmar", async () => {
  const user = userEvent.setup();
  const confirm = vi.fn();
  render(
    <AlertDialog>
      <AlertDialogTrigger>Abrir confirmação</AlertDialogTrigger>
      <AlertDialogContent className="ag-review" data-theme="light">
        <AlertDialogTitle>Confirmar demonstração</AlertDialogTitle>
        <AlertDialogDescription>Ação sintética, sem efeito externo.</AlertDialogDescription>
        <AlertDialogAction onClick={confirm}>Confirmar</AlertDialogAction>
        <AlertDialogCancel>Cancelar</AlertDialogCancel>
      </AlertDialogContent>
    </AlertDialog>,
  );
  const trigger = screen.getByRole("button", { name: "Abrir confirmação" });
  await user.click(trigger);
  const cancel = screen.getByRole("button", { name: "Cancelar" });
  const action = screen.getByRole("button", { name: "Confirmar" });
  for (const control of [action, cancel]) {
    expect(control).toHaveAttribute("data-ui", "button");
    expect(control).toHaveAttribute("data-size", "default");
  }
  expect(action).toHaveAttribute("data-variant", "primary");
  expect(cancel).toHaveAttribute("data-variant", "outline");
  expect(cancel).toHaveFocus();
  await user.click(cancel);
  expect(confirm).not.toHaveBeenCalled();
  expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
  expect(trigger).toHaveFocus();
  await user.click(trigger);
  await user.click(screen.getByRole("button", { name: "Confirmar" }));
  expect(confirm).toHaveBeenCalledTimes(1);
  expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
});
