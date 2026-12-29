import { act } from "react";
import { hydrateRoot, type Root } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { QueryClientProvider } from "@tanstack/react-query";
import { within } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { AgentInboxList } from "@/app/app/ai/inbox/_components/AgentInboxList";
import { makeQueryClient } from "@/lib/query/client";

vi.mock("@/hooks/auth/AuthProvider", () => ({ usePermission: () => true }));
vi.mock("@/hooks/i18n/useT", () => ({ useT: () => (texto: string) => texto }));

it("hidrata a Central sem recriar o HTML quando o sino já recebeu a lista vazia", async () => {
  const servidor = makeQueryClient();
  const navegador = makeQueryClient();
  const central = (client: typeof servidor) => (
    <QueryClientProvider client={client}>
      <AgentInboxList canResolve />
    </QueryClientProvider>
  );
  const container = document.createElement("div");
  document.body.append(container);
  const erros: unknown[] = [];
  let root: Root | undefined;
  try {
    container.innerHTML = renderToString(central(servidor));
    const aba = within(container).getByRole("tab", { name: "Abertos" });
    // O cabeçalho pode terminar a consulta antes de hidratar a página.
    navegador.setQueryData(["agent-inbox", "open"], { items: [], open_count: 0 });
    await act(async () => {
      root = hydrateRoot(container, central(navegador), {
        onRecoverableError: (erro) => erros.push(erro),
      });
    });
    expect(erros).toEqual([]);
    expect(within(container).getByRole("tab", { name: "Abertos (0)" })).toBe(aba);
    expect(within(container).getByText("Nenhum aviso em aberto")).toBeVisible();
  } finally {
    act(() => root?.unmount());
    container.remove();
    servidor.clear();
    navegador.clear();
  }
});
