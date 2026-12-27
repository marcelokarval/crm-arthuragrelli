import { createRef } from "react";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCaption, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

afterEach(cleanup);

describe("contratos dos primitives de informação", () => {
  it.each(["default", "neutral", "secondary", "outline", "success", "warning", "error", "destructive", "info"] as const)("badge conserva texto e variante %s", (variant) => {
    render(<Badge variant={variant} aria-label="Estado sintético" className="consumer-class">Pendente</Badge>);
    const badge = screen.getByLabelText("Estado sintético");
    expect(badge.textContent).toBe("Pendente");
    expect(badge.getAttribute("data-variant")).toBe(variant);
    expect(badge.classList.contains("consumer-class")).toBe(true);
  });
  it("abas conservam refs, relação painel e navegação por teclado com disabled", async () => {
    const ref = createRef<HTMLButtonElement>();
    render(<Tabs defaultValue="one"><TabsList aria-label="Abas sintéticas">
      <TabsTrigger ref={ref} value="one">Uma</TabsTrigger>
      <TabsTrigger value="disabled" disabled>Indisponível</TabsTrigger>
      <TabsTrigger value="two">Duas</TabsTrigger>
    </TabsList><TabsContent value="one">Primeiro painel</TabsContent><TabsContent value="two">Segundo painel</TabsContent></Tabs>);
    const first = screen.getByRole("tab", { name: "Uma" });
    expect(ref.current).toBe(first);
    first.focus();
    fireEvent.keyDown(first, { key: "ArrowRight" });
    await waitFor(() => expect(screen.getByRole("tab", { name: "Duas" }).getAttribute("aria-selected")).toBe("true"));
    const selected = screen.getByRole("tab", { name: "Duas" });
    expect(document.activeElement).toBe(selected);
    expect(screen.getByRole("tabpanel").id).toBe(selected.getAttribute("aria-controls"));
    expect(screen.getByRole("tabpanel").textContent).toBe("Segundo painel");
  });
  it("tabela mantém caption, cabeçalhos, ref e estado selecionado sem criar seleção", () => {
    const ref = createRef<HTMLTableElement>();
    render(<Table ref={ref}><TableCaption>Dados sintéticos</TableCaption><TableHeader><TableRow><TableHead scope="col">Origem</TableHead></TableRow></TableHeader><TableBody><TableRow data-state="selected"><TableCell>Exemplo longo preservado</TableCell></TableRow></TableBody></Table>);
    const table = screen.getByRole("table", { name: "Dados sintéticos" });
    expect(ref.current).toBe(table);
    expect(screen.getByRole("columnheader").getAttribute("scope")).toBe("col");
    expect(screen.getByRole("cell").parentElement?.getAttribute("data-state")).toBe("selected");
    expect(table.parentElement?.getAttribute("data-ui")).toBe("table-scroll");
    expect(screen.queryByRole("checkbox")).toBeNull();
  });
});
