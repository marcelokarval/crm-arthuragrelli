import React, { createRef, useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui/select";

afterEach(cleanup);

describe("controles analíticos preservam contratos reais", () => {
  it("Button mantém ref, aliases, asChild e bloqueio nativo fornecido pelo consumidor", () => {
    const click = vi.fn();
    const ref = createRef<HTMLButtonElement>();
    render(
      <>
        <Button ref={ref} variant="default" size="sm" aria-busy disabled onClick={click}>
          Salvar
        </Button>
        <Button asChild variant="link">
          <a href="#inbox">Voltar</a>
        </Button>
      </>,
    );
    const button = screen.getByRole("button", { name: "Salvar" });
    expect(ref.current).toBe(button);
    expect(button.getAttribute("data-variant")).toBe("default");
    expect(button.getAttribute("aria-busy")).toBe("true");
    fireEvent.click(button);
    expect(click).not.toHaveBeenCalled();
    expect(screen.getByRole("link").getAttribute("href")).toBe("#inbox");
    expect(screen.getByRole("link").getAttribute("data-ui")).toBe("button");
  });
  it("campos conservam label, erro associado, readonly, valor e refs", () => {
    const inputRef = createRef<HTMLInputElement>();
    const textRef = createRef<HTMLTextAreaElement>();
    render(
      <>
        <Label htmlFor="nome">Nome</Label>
        <Input
          id="nome"
          ref={inputRef}
          value="Exemplo"
          readOnly
          aria-invalid
          aria-describedby="erro"
        />
        <span id="erro">Confira o nome</span>
        <Textarea ref={textRef} aria-label="Nota" defaultValue="Texto" disabled />
      </>,
    );
    expect(screen.getByLabelText("Nome")).toBe(inputRef.current);
    expect(inputRef.current?.readOnly).toBe(true);
    expect(inputRef.current?.getAttribute("aria-describedby")).toBe("erro");
    expect(inputRef.current?.value).toBe("Exemplo");
    expect(textRef.current?.value).toBe("Texto");
    expect(textRef.current?.disabled).toBe(true);
  });
  it("Switch continua controlado e não alterna disabled", () => {
    function Fixture() {
      const [value, setValue] = useState(false);
      return (
        <>
          <Switch aria-label="Ativo" checked={value} onCheckedChange={setValue} />
          <Switch aria-label="Bloqueado" disabled />
        </>
      );
    }
    render(<Fixture />);
    const active = screen.getByRole("switch", { name: "Ativo" });
    fireEvent.click(active);
    expect(active.getAttribute("aria-checked")).toBe("true");
    const disabled = screen.getByRole("switch", { name: "Bloqueado" });
    fireEvent.click(disabled);
    expect(disabled.getAttribute("aria-checked")).toBe("false");
  });
  it("Select mantém portal, seleção, item disabled e nome acessível", async () => {
    HTMLElement.prototype.scrollIntoView = vi.fn();
    const changed = vi.fn();
    render(
      <Select defaultOpen defaultValue="um" onValueChange={changed}>
        <SelectTrigger aria-label="Canal">
          <SelectValue />
        </SelectTrigger>
        <SelectContent className="ag-review" data-theme="dark">
          <SelectItem value="um">Um</SelectItem>
          <SelectItem value="dois">Dois</SelectItem>
          <SelectItem value="tres" disabled>
            Três
          </SelectItem>
        </SelectContent>
      </Select>,
    );
    const list = await screen.findByRole("listbox");
    expect(list.getAttribute("data-ui")).toBe("select-content");
    expect(list.getAttribute("data-theme")).toBe("dark");
    expect(screen.getByRole("option", { name: "Três" }).getAttribute("aria-disabled")).toBe("true");
    fireEvent.click(screen.getByRole("option", { name: "Dois" }));
    expect(changed).toHaveBeenCalledWith("dois");
  });
});
