import { useEffect, useState } from "react";
import { renderToString } from "react-dom/server";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AnalyticShellFrame } from "./AnalyticShellFrame";

afterEach(cleanup);

describe("frame compartilhado sem domínio", () => {
  it("SSR contém slots e conteúdo sem provider de autenticação", () => {
    const html = renderToString(<AnalyticShellFrame collapsed={false} identity="Marca sintética" tools="Ferramentas" sidebar="Menu" footer="Rodapé">Conteúdo</AnalyticShellFrame>);
    expect(html).toContain('data-frame-mode="analytic"');
    expect(html).toContain('role="banner"');
    for (const text of ["Marca sintética", "Ferramentas", "Menu", "Rodapé", "Conteúdo"]) expect(html).toContain(text);
  });
  it("marca fica na sidebar e o header contém contexto e ferramentas", () => {
    const { container } = render(<AnalyticShellFrame collapsed={false} identity="Marca sintética" breadcrumb="Contexto sintético" tools="Ferramentas globais">Conteúdo</AnalyticShellFrame>);
    const header = container.querySelector('[data-ui="shell-header"]')!;
    const sidebar = container.querySelector('[data-ui="shell-sidebar"]')!;
    expect(sidebar.textContent).toContain("Marca sintética");
    expect(header.textContent).not.toContain("Marca sintética");
    expect(header.textContent).toContain("Contexto sintético");
    expect(header.textContent).toContain("Ferramentas globais");
    expect(container.querySelector('[data-ui="shell-modules"]')).toBeNull();
  });
  it("vitrine pode renderizar conteúdo sem landmark main aninhado", () => {
    render(<main><AnalyticShellFrame contentAs="div" collapsed={false}>Vitrine</AnalyticShellFrame></main>);
    expect(screen.getAllByRole("main")).toHaveLength(1);
  });
  it("modo e colapso não remontam main ou estado filho", () => {
    const mount = vi.fn();
    function Draft() {
      const [value, setValue] = useState(0);
      useEffect(() => { mount(); }, []);
      return <button onClick={() => setValue(value + 1)}>Rascunho {value}</button>;
    }
    const { rerender } = render(<AnalyticShellFrame collapsed={false} visualMode="legacy"><Draft /></AnalyticShellFrame>);
    const main = screen.getByRole("main");
    const button = screen.getByRole("button");
    fireEvent.click(button);
    for (const mode of ["analytic", "legacy", "analytic"] as const) {
      rerender(<AnalyticShellFrame collapsed={true} visualMode={mode}><Draft /></AnalyticShellFrame>);
      expect(screen.getByRole("main")).toBe(main);
      expect(screen.getByRole("button")).toBe(button);
      expect(button.textContent).toBe("Rascunho 1");
    }
    expect(mount).toHaveBeenCalledTimes(1);
  });
});

