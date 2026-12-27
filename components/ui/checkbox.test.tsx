import * as React from "react";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, it, vi } from "vitest";
import { Checkbox } from "./checkbox";

afterEach(cleanup);

it("preserva associação ao label, Space, estado controlado e ref nativa", async () => {
  const user = userEvent.setup();
  const reference = React.createRef<HTMLInputElement>();
  const changed = vi.fn();
  function Preference() {
    const [checked, setChecked] = React.useState(false);
    return <label htmlFor="preference">Preferência
      <Checkbox id="preference" ref={reference} checked={checked}
        onChange={(event) => { changed(event.currentTarget.checked); setChecked(event.currentTarget.checked); }} />
    </label>;
  }
  render(<Preference />);
  const input = screen.getByRole("checkbox", { name: "Preferência" }) as HTMLInputElement;
  expect(reference.current).toBe(input);
  await user.click(screen.getByText("Preferência"));
  expect(input.checked).toBe(true);
  input.focus();
  await user.keyboard(" ");
  expect(input.checked).toBe(false);
  expect(changed.mock.calls).toEqual([[true], [false]]);
});

it("preserva defaultChecked e a submissão nativa; disabled não altera estado nem entra no formulário", async () => {
  const user = userEvent.setup();
  const changed = vi.fn();
  const view = render(<form aria-label="Preferências">
    <label htmlFor="enabled">Ativa</label>
    <Checkbox id="enabled" name="enabled" value="yes" defaultChecked />
    <label htmlFor="disabled">Bloqueada</label>
    <Checkbox id="disabled" name="disabled" value="yes" disabled defaultChecked onChange={changed} />
  </form>);
  const form = view.container.querySelector("form")!;
  expect(Array.from(new FormData(form).entries())).toEqual([["enabled", "yes"]]);
  await user.click(screen.getByText("Bloqueada"));
  expect(changed).not.toHaveBeenCalled();
  expect((screen.getByRole("checkbox", { name: "Bloqueada" }) as HTMLInputElement).checked).toBe(true);
  await user.click(screen.getByText("Ativa"));
  expect(Array.from(new FormData(form).entries())).toEqual([]);
});
