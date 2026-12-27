import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";

import { FunisClient, vizinhoAoMover, type FunilDaLista } from "./_client";

const mutations = vi.hoisted(() => ({ criar: vi.fn(), editar: vi.fn(), arquivar: vi.fn() }));
vi.mock("@/hooks/pipelines/usePipelines", () => ({
  useCriarFunil: () => ({ mutate: mutations.criar, isPending: false }),
  useEditarFunil: () => ({ mutate: mutations.editar, isPending: false }),
  useArquivarFunil: () => ({ mutate: mutations.arquivar, isPending: false }),
}));
vi.mock("./_components/ImportarLeads", () => ({
  ImportarLeads: () => <button>Importar planilha</button>,
}));
afterEach(() => {
  cleanup();
  vi.resetAllMocks();
});

const funil = (id: string): FunilDaLista => ({
  id,
  name: id,
  slug: id,
  description: null,
  position: 1000,
  is_default: false,
});

/**
 * A conta do `i - 2` é a única lógica não-óbvia da tela, e ela erra em silêncio:
 * um funil que "sobe" e não sai do lugar parece lentidão, não bug.
 */
describe("vizinhoAoMover", () => {
  const lista = [funil("a"), funil("b"), funil("c"), funil("d")];

  it("subir troca com quem está acima — o novo vizinho de cima é quem estava DUAS casas acima", () => {
    expect(vizinhoAoMover(lista, 2, "subir")).toBe("a");
  });

  it("subir da segunda posição leva ao topo (sem vizinho de cima)", () => {
    expect(vizinhoAoMover(lista, 1, "subir")).toBeNull();
  });

  it("descer põe o funil logo abaixo do vizinho de baixo", () => {
    expect(vizinhoAoMover(lista, 0, "descer")).toBe("b");
  });

  it("descer do penúltimo aponta para o último", () => {
    expect(vizinhoAoMover(lista, 2, "descer")).toBe("d");
  });

  it("não inventa vizinho fora da lista", () => {
    // A tela desabilita as setas nas pontas; se um dia deixar de desabilitar,
    // isto vira `depois_de: null` (topo) em vez de um id inexistente que a rota
    // recusaria com 422.
    expect(vizinhoAoMover(lista, 0, "subir")).toBeNull();
    expect(vizinhoAoMover(lista, 3, "descer")).toBeNull();
  });
});

describe("FunisClient — composição e capacidades existentes", () => {
  const lista: [FunilDaLista, FunilDaLista] = [
    { ...funil("a"), name: "Pedidos", is_default: true },
    { ...funil("b"), name: "Consultas" },
  ];
  const title = (
    <div>
      <h1>Funis</h1>
    </div>
  );

  it("leitura mostra quatro colunas e links, sem oferecer escrita ou seleção em lote", () => {
    render(<FunisClient funis={lista} podeGerenciar={false} podeImportar={false} title={title} />);
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    const table = screen.getByRole("table", { name: "Funis" });
    expect(
      within(table)
        .getAllByRole("columnheader")
        .map((h) => h.textContent),
    ).toEqual(["Nome", "Tipo", "Rota", "Ações"]);
    expect(screen.getByTestId("abrir-a")).toHaveAttribute("href", "/app/pipelines/a");
    expect(screen.getByTestId("funil-a")).toHaveTextContent("/a");
    expect(screen.queryByRole("checkbox")).toBeNull();
    expect(screen.queryByTestId("novo-funil")).toBeNull();
    expect(screen.queryByTestId("renomear-a")).toBeNull();
    expect(screen.queryByRole("button", { name: "Importar planilha" })).toBeNull();
  });

  it("importação conserva a permissão própria sem oferecer gestão", () => {
    render(<FunisClient funis={lista} podeGerenciar={false} podeImportar title={title} />);
    expect(screen.getByRole("button", { name: "Importar planilha" })).toBeInTheDocument();
    expect(screen.queryByTestId("novo-funil")).toBeNull();
    expect(screen.queryByTestId("subir-b")).toBeNull();
  });

  it("reordena pelo vizinho existente e apresenta o readback da resposta", () => {
    mutations.editar.mockImplementation((_, callbacks) =>
      callbacks.onSuccess({ data: { pipelines: [lista[1], lista[0]] } }),
    );
    render(<FunisClient funis={lista} podeGerenciar podeImportar={false} title={title} />);
    expect(screen.getByTestId("subir-a")).toBeDisabled();
    expect(screen.getByTestId("descer-b")).toBeDisabled();
    fireEvent.click(screen.getByTestId("subir-b"));
    expect(mutations.editar).toHaveBeenNthCalledWith(
      1,
      { id: "b", patch: { depois_de: null } },
      expect.any(Object),
    );
    const rows = screen.getAllByRole("row").slice(1);
    expect(rows[0]).toHaveAttribute("data-testid", "funil-b");
    expect(screen.getByTestId("subir-b")).toBeDisabled();
  });

  it("renomeia por Enter, cancela por Escape e reconcilia novas props do servidor", () => {
    mutations.editar.mockImplementation((_, callbacks) =>
      callbacks.onSuccess({ data: { pipelines: [{ ...lista[0], name: "Obras" }, lista[1]] } }),
    );
    const props = { funis: lista, podeGerenciar: true, podeImportar: false, title };
    const view = render(<FunisClient {...props} />);
    fireEvent.click(screen.getByTestId("renomear-a"));
    fireEvent.change(screen.getByTestId("nome-a"), { target: { value: "Obras" } });
    fireEvent.keyDown(screen.getByTestId("nome-a"), { key: "Enter" });
    expect(mutations.editar).toHaveBeenNthCalledWith(
      1,
      { id: "a", patch: { name: "Obras" } },
      expect.any(Object),
    );
    expect(screen.getByTestId("abrir-a")).toHaveTextContent("Obras");
    fireEvent.click(screen.getByTestId("renomear-a"));
    fireEvent.keyDown(screen.getByTestId("nome-a"), { key: "Escape" });
    expect(screen.queryByTestId("nome-a")).toBeNull();
    expect(mutations.editar).toHaveBeenCalledTimes(1);
    view.rerender(<FunisClient {...props} funis={[{ ...lista[0], name: "Servidor" }]} />);
    expect(screen.getByTestId("abrir-a")).toHaveTextContent("Servidor");
    expect(screen.queryByTestId("funil-b")).toBeNull();
  });

  it("arquivamento exige confirmação e conserva a recusa inteira junto do painel", () => {
    const refusal =
      "Este funil recebe dados de um formulário ativo. Desative o formulário antes de arquivar.";
    mutations.arquivar.mockImplementation((_, callbacks) => callbacks.onError(new Error(refusal)));
    render(<FunisClient funis={lista} podeGerenciar podeImportar={false} title={title} />);
    fireEvent.click(screen.getByTestId("arquivar-b"));
    expect(mutations.arquivar).not.toHaveBeenCalled();
    fireEvent.click(screen.getByTestId("arquivar-confirmar-b"));
    expect(mutations.arquivar).toHaveBeenNthCalledWith(
      1,
      { id: "b", definitivo: false },
      expect.any(Object),
    );
    expect(
      within(screen.getByTestId("arquivar-painel-b")).getByTestId("arquivar-erro-b"),
    ).toHaveTextContent(refusal);
    fireEvent.click(
      within(screen.getByTestId("arquivar-painel-b")).getByRole("button", { name: "Cancelar" }),
    );
    expect(screen.queryByTestId("arquivar-painel-b")).toBeNull();
  });

  it("estado vazio mantém criação na própria tela e atualiza a lista pelo readback", () => {
    mutations.criar.mockImplementation((_, callbacks) =>
      callbacks.onSuccess({ data: { pipelines: [lista[1]] } }),
    );
    render(<FunisClient funis={[]} podeGerenciar podeImportar={false} title={title} />);
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    fireEvent.click(screen.getByRole("button", { name: "Criar meu primeiro funil" }));
    fireEvent.change(screen.getByTestId("nome-do-novo-funil"), {
      target: { value: " Consultas " },
    });
    fireEvent.click(screen.getByTestId("confirmar-novo-funil"));
    expect(mutations.criar).toHaveBeenNthCalledWith(1, "Consultas", expect.any(Object));
    expect(screen.getByTestId("funil-b")).toHaveTextContent("Consultas");
    expect(screen.queryByTestId("form-novo-funil")).toBeNull();
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
  });
});
