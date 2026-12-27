/**
 * O TEMA DA PRIMEIRA RENDERIZAÇÃO DO CLIENTE É O MESMO QUE O SERVIDOR MANDOU.
 *
 * ═══ O DEFEITO QUE ESTE ARQUIVO EXISTE PARA IMPEDIR ═══
 *
 * `ThemeProvider` inicializava `theme`/`systemTheme` com
 * `useState(() => readStoredTheme())` / `useState(() => getSystemTheme())`.
 * Essas funções checam `typeof window === "undefined"` para decidir a fonte:
 * no servidor (sem `window`) sempre devolvem "system"/"light"; no navegador,
 * leem `localStorage`/`matchMedia` de verdade.
 *
 * O problema: o inicializador de `useState` roda de novo na hidratação — que
 * É a primeira renderização do cliente, a mesma que o React compara contra o
 * HTML que o servidor mandou. Um usuário com tema salvo "dark" produzia,
 * nessa comparação, um servidor dizendo "system" e um cliente dizendo "dark"
 * — e como `ThemeToggle` deriva o ícone e o `aria-label` de `theme`, a
 * divergência aparecia literalmente no atributo, reproduzindo byte a byte o
 * "Runtime Error: hydration mismatch" relatado (aria-label "Tema: dark" no
 * cliente contra "Tema: system" no servidor, ícone Moon contra MonitorPlay).
 *
 * O comentário que o código tinha ("não causa hydration mismatch porque o
 * inline script no layout já setou o data-theme antes do paint") confundia
 * duas coisas: o script inline manipula o ATRIBUTO `data-theme` do `<html>`
 * diretamente, fora do React — isso evita o flash visual de CSS, mas é cego
 * para a árvore React em si, que continua sendo comparada por conteúdo.
 *
 * ═══ POR QUE A RECEITA ABAIXO É FIEL, E NÃO UM TRUQUE DE jsdom ═══
 *
 * `renderToStaticMarkup` nunca roda `useEffect` — é o mesmo motivo que
 * `tests/unit/marca-sem-divergencia-de-hidratacao.test.tsx` usa para testar
 * hydration mismatch de marca. Isso o torna um substituto fiel tanto da
 * saída REAL do servidor quanto da saída da PRIMEIRA renderização do
 * cliente (a que a hidratação compara) — porque nos dois casos nenhum
 * efeito rodou ainda, só o corpo síncrono do componente.
 *
 * Em jsdom `window` sempre existe, então "renderizar como servidor" exige
 * apagá-lo de propósito do escopo global durante a chamada — `renderToStaticMarkup`
 * não toca em nenhuma API de DOM, então isso é seguro. "Renderizar como a
 * primeira passada do cliente" é a MESMA chamada com `window` de volta e
 * `localStorage` populado como o de um usuário retornando.
 *
 * ═══ SABOTAGEM QUE ESTE ARQUIVO JÁ REPROVOU ═══
 *
 * Voltar `useState<Theme>(() => readStoredTheme())` /
 * `useState<ResolvedTheme>(() => getSystemTheme())` (o defeito de volta, com
 * o conserto no lugar): as duas asserções de igualdade ficam vermelhas —
 * `doPrimeiraRenderCliente` passa a dizer "Tema: dark" enquanto `doServidor`
 * continua dizendo "Tema: system".
 */
import { act } from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import type { Root } from "react-dom/client";
import { fireEvent, screen } from "@testing-library/react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { STORAGE_KEY as CHAVE } from "@/lib/theme";
import type { ThemeProvider as ThemeProviderType } from "@/lib/theme";
import type { ThemeToggle as ThemeToggleType } from "@/components/theme/theme-toggle";
import type { useTheme as UseThemeType } from "@/lib/theme";

vi.mock("react-hotkeys-hook", () => ({ useHotkeys: () => {} }));

let sistema: ReturnType<typeof stubMatchMedia>;
const roots: Root[] = [];
function stubMatchMedia(prefersDark: boolean) {
  const listeners = new Set<(event: MediaQueryListEvent) => void>();
  const mql = {
    matches: prefersDark,
    media: "(prefers-color-scheme: dark)",
    addEventListener: vi.fn((_event: string, listener: (event: MediaQueryListEvent) => void) =>
      listeners.add(listener),
    ),
    removeEventListener: vi.fn((_event: string, listener: (event: MediaQueryListEvent) => void) =>
      listeners.delete(listener),
    ),
  };
  window.matchMedia = vi.fn(() => mql) as unknown as typeof window.matchMedia;
  return {
    mql,
    mudar(dark: boolean) {
      mql.matches = dark;
      listeners.forEach((listener) => listener({ matches: dark } as MediaQueryListEvent));
    },
    listeners,
  };
}

let ThemeProvider: typeof ThemeProviderType;
let ThemeToggle: typeof ThemeToggleType;
let useTheme: typeof UseThemeType;
let ARVORE: React.ReactElement;

beforeEach(async () => {
  window.localStorage.clear();
  sistema = stubMatchMedia(false);
  // O cache do external store (`temaEmCache`/`sistemaEmCache`) mora no MÓDULO,
  // não no componente — de propósito, é o que faz `toggle()` funcionar sem
  // reler o storage a cada chamada. Mas isso faz um teste que rodasse antes
  // vazar cache para o de depois. `resetModules` + reimportar dá a cada `it`
  // um módulo (e um cache) genuinamente zerado, igual a uma aba nova.
  vi.resetModules();
  ({ ThemeProvider, useTheme } = await import("@/lib/theme"));
  ({ ThemeToggle } = await import("@/components/theme/theme-toggle"));
  ARVORE = (
    <ThemeProvider>
      <ThemeToggle />
    </ThemeProvider>
  );
});

afterEach(() => {
  act(() => roots.splice(0).forEach((root) => root.unmount()));
  document.body.innerHTML = "";
  document.documentElement.removeAttribute("data-theme");
  vi.restoreAllMocks();
});

/** O que o servidor Node (sem `window`) produz — `renderToStaticMarkup` nunca roda efeito. */
function renderizarComoServidor(): string {
  const janelaReal = globalThis.window;
  // @ts-expect-error — apagar de propósito para `typeof window === "undefined"` ser verdade.
  delete globalThis.window;
  try {
    return renderToStaticMarkup(ARVORE);
  } finally {
    globalThis.window = janelaReal;
  }
}

/** O que a PRIMEIRA renderização do cliente produz — mesma chamada, `window` de verdade. */
function renderizarComoPrimeiraPassadaDoCliente(): string {
  return renderToStaticMarkup(ARVORE);
}

describe("o tema não diverge entre o SSR e a primeira renderização do cliente", () => {
  it("hidrata o controle real e preserva dark sem erro recuperável", async () => {
    localStorage.setItem(CHAVE, "dark");
    const container = document.createElement("div");
    container.innerHTML = renderizarComoServidor();
    document.body.appendChild(container);
    const onRecoverableError = vi.fn();
    await act(async () => {
      roots.push(hydrateRoot(container, ARVORE, { onRecoverableError }));
    });
    expect(onRecoverableError).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: /Tema: Escuro/ })).toBeTruthy();
  });
  it("com tema salvo 'dark', a primeira passada do cliente bate com o servidor", () => {
    window.localStorage.setItem(CHAVE, "dark");

    const doServidor = renderizarComoServidor();
    const doCliente = renderizarComoPrimeiraPassadaDoCliente();

    // Os dois precisam dizer "system" — é o valor que `readStoredTheme()`
    // devolve sem `window`, e é o que a hidratação tem de bater ANTES do
    // efeito que sincroniza com o localStorage rodar.
    expect(doServidor).toContain("Tema: Sistema");
    expect(
      doCliente,
      "A primeira renderização do cliente leu o localStorage direto no " +
        "inicializador do useState, produzindo 'Tema: dark' — diferente do " +
        "que o servidor mandou ('Tema: system'). É o hydration mismatch.",
    ).toContain("Tema: Sistema");
    expect(doCliente).toBe(doServidor);
  });

  it("com tema salvo 'light', a primeira passada do cliente também bate", () => {
    window.localStorage.setItem(CHAVE, "light");

    const doServidor = renderizarComoServidor();
    const doCliente = renderizarComoPrimeiraPassadaDoCliente();

    expect(doCliente).toBe(doServidor);
  });

  it("GUARDA DE VACUIDADE: depois do efeito, o tema real aparece", () => {
    // Sem este caso, os dois de cima passariam num componente que nunca
    // reflete o tema salvo — "sempre system" bateria com "sempre system"
    // para sempre, e o defeito oposto (a preferência do usuário nunca é
    // lida) passaria despercebido.
    window.localStorage.setItem(CHAVE, "dark");
    const container = document.createElement("div");
    document.body.appendChild(container);
    act(() => {
      const root = createRoot(container);
      roots.push(root);
      root.render(ARVORE);
    });
    expect(container.innerHTML).toContain("Tema: Escuro");
  });
});

function EstadoDeTema() {
  const { theme, resolvedTheme, setTheme } = useTheme();
  return (
    <>
      <output>
        {theme}/{resolvedTheme}
      </output>
      <button onClick={() => setTheme("light")}>Escolher claro</button>
      <button onClick={() => setTheme("system")}>Seguir sistema</button>
    </>
  );
}

function montar(children: React.ReactNode = <EstadoDeTema />) {
  const container = document.createElement("div");
  document.body.appendChild(container);
  const root = createRoot(container);
  roots.push(root);
  act(() => root.render(<ThemeProvider>{children}</ThemeProvider>));
  return root;
}

describe("preferência system, escolhas explícitas e listener do sistema", () => {
  it.each([
    ["dark", "absent", "dark"],
    ["dark", "throws", "dark"],
    ["system", "absent", "light"],
    ["system", "throws", "light"],
  ] as const)("mantém preferência %s utilizável com matchMedia %s", (stored, failure, expected) => {
    localStorage.setItem(CHAVE, stored);
    Object.defineProperty(window, "matchMedia", {
      configurable: true, writable: true,
      value: failure === "absent" ? undefined : () => { throw new Error("API indisponível"); },
    });
    expect(() => montar()).not.toThrow();
    expect(screen.getByRole("status").textContent).toBe(`${stored}/${expected}`);
    expect(document.documentElement.dataset.theme).toBe(expected);
    fireEvent.click(screen.getByRole("button", { name: "Escolher claro" }));
    expect(screen.getByRole("status").textContent).toBe("light/light");
    expect(localStorage.getItem(CHAVE)).toBe("light");
  });

  it("sem preferência salva segue o OS e acompanha mudanças", () => {
    sistema.mudar(true);
    montar();
    expect(screen.getByRole("status").textContent).toBe("system/dark");
    expect(document.documentElement.getAttribute("data-theme")).toBe("dark");
    act(() => sistema.mudar(false));
    expect(screen.getByRole("status").textContent).toBe("system/light");
    expect(document.documentElement.getAttribute("data-theme")).toBe("light");
    expect(localStorage.getItem(CHAVE)).toBeNull();
  });

  it.each(["light", "dark"] as const)(
    "preserva preferência explícita %s mesmo com mudanças do OS",
    (theme) => {
      localStorage.setItem(CHAVE, theme);
      montar();
      act(() => sistema.mudar(true));
      act(() => sistema.mudar(false));
      expect(screen.getByRole("status").textContent).toBe(`${theme}/${theme}`);
      expect(document.documentElement.getAttribute("data-theme")).toBe(theme);
      expect(localStorage.getItem(CHAVE)).toBe(theme);
    },
  );

  it("escolher system volta a seguir o OS e persiste a preferência", () => {
    localStorage.setItem(CHAVE, "dark");
    montar();
    fireEvent.click(screen.getByRole("button", { name: "Seguir sistema" }));
    expect(screen.getByRole("status").textContent).toBe("system/light");
    expect(localStorage.getItem(CHAVE)).toBe("system");
    act(() => sistema.mudar(true));
    expect(screen.getByRole("status").textContent).toBe("system/dark");
    fireEvent.click(screen.getByRole("button", { name: "Escolher claro" }));
    act(() => sistema.mudar(false));
    act(() => sistema.mudar(true));
    expect(screen.getByRole("status").textContent).toBe("light/light");
  });

  it("remove listener na desmontagem e relembra o OS ao remontar", () => {
    const root = montar();
    expect(sistema.listeners.size).toBe(1);
    act(() => root.unmount());
    roots.splice(roots.indexOf(root), 1);
    expect(sistema.listeners.size).toBe(0);
    sistema.mudar(true);
    montar();
    expect(screen.getByRole("status").textContent).toBe("system/dark");
    expect(sistema.listeners.size).toBe(1);
  });

  it("compartilha um listener entre providers e mantém atualização até o último desmontar", () => {
    const first = montar();
    montar();
    expect(sistema.mql.addEventListener).toHaveBeenCalledTimes(1);
    act(() => first.unmount());
    roots.splice(roots.indexOf(first), 1);
    expect(sistema.listeners.size).toBe(1);
    act(() => sistema.mudar(true));
    expect(screen.getByRole("status").textContent).toBe("system/dark");
  });

  it.each([false, true])(
    "menu de tema oferece Sistema por teclado (label visível: %s)",
    async (showLabel) => {
      const { default: userEvent } = await import("@testing-library/user-event");
      const user = userEvent.setup();
      localStorage.setItem(CHAVE, "dark");
      montar(
        <ThemeToggle
          showLabel={showLabel}
          contentClassName={showLabel ? "ag-review fonte-fixture" : undefined}
        />,
      );
      await user.tab();
      await user.keyboard("{Enter}");
      const system = await screen.findByRole("menuitemradio", { name: "Sistema" });
      const menu = screen.getByRole("menu");
      expect(document.documentElement.getAttribute("data-theme")).toBe("dark");
      if (showLabel) {
        expect(menu.classList.contains("ag-review")).toBe(true);
        expect(menu.classList.contains("fonte-fixture")).toBe(true);
        expect(menu.getAttribute("data-theme")).toBe("dark");
      } else {
        // Evita redeclarar a paleta legada no portal do CRM: tokens de marca
        // e tema efetivo vêm do body/html, inclusive ao selecionar Sistema.
        expect(menu.hasAttribute("data-theme")).toBe(false);
      }
      expect(
        screen.getByRole("menuitemradio", { name: "Escuro" }).getAttribute("aria-checked"),
      ).toBe("true");
      system.focus();
      await user.keyboard("{Enter}");
      expect(localStorage.getItem(CHAVE)).toBe("system");
      expect(document.documentElement.getAttribute("data-theme")).toBe("light");
      expect(screen.getByRole("button", { name: /Tema: Sistema/ })).toBe(document.activeElement);
    },
  );
});

describe("script antes da hidratação usa a mesma preferência", () => {
  const layout = readFileSync(resolve(process.cwd(), "app/layout.tsx"), "utf8");
  const script = layout.match(/const THEME_INIT_SCRIPT = `([^`]+)`;/)?.[1];

  it.each([
    [null, true, "dark"],
    [null, false, "light"],
    ["system", true, "dark"],
    ["system", false, "light"],
    ["light", true, "light"],
    ["dark", false, "dark"],
    ["invalido", true, "dark"],
  ])("storage %s / OS escuro %s → %s", (stored, dark, expected) => {
    expect(script).toBeTruthy();
    if (stored !== null) localStorage.setItem(CHAVE, String(stored));
    sistema.mudar(Boolean(dark));
    window.eval(script!);
    expect(document.documentElement.getAttribute("data-theme")).toBe(expected);
  });

  it("dark explícito sobrevive matchMedia indisponível", () => {
    localStorage.setItem(CHAVE, "dark");
    window.matchMedia = vi.fn(() => {
      throw new Error("indisponível");
    });
    window.eval(script!);
    expect(document.documentElement.getAttribute("data-theme")).toBe("dark");
  });

  it("sem acesso ao storage segue OS escuro antes da hidratação", () => {
    sistema.mudar(true);
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("indisponível");
    });
    window.eval(script!);
    expect(document.documentElement.getAttribute("data-theme")).toBe("dark");
  });
});
