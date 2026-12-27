import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import type { ThemeProvider as Provider, useTheme as ThemeHook } from "@/lib/theme";

const navigation = vi.hoisted(() => ({ pathname: "/design-agrelli" }));
vi.mock("next/navigation", () => ({ usePathname: () => navigation.pathname }));

// Isola só a renderização da biblioteca: a resolução do tema continua sendo real.
vi.mock("sonner", () => ({
  Toaster: ({
    theme,
    duration,
    position,
  }: {
    theme: string;
    duration?: number;
    position?: string;
  }) => (
    <output data-testid="toast-theme" data-duration={duration} data-position={position}>
      {theme}
    </output>
  ),
}));

afterEach(() => {
  cleanup();
  window.localStorage.clear();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

it("acompanha o tema canônico, preferência do sistema e opções do consumidor", async () => {
  window.localStorage.clear();
  let onSystemChange: ((event: { matches: boolean }) => void) | undefined;
  vi.stubGlobal("matchMedia", () => ({
    matches: true,
    addEventListener: (_event: string, listener: typeof onSystemChange) => {
      onSystemChange = listener;
    },
    removeEventListener: vi.fn(),
  }));
  vi.resetModules();
  const {
    ThemeProvider,
    useTheme,
  }: { ThemeProvider: typeof Provider; useTheme: typeof ThemeHook } = await import("@/lib/theme");
  const { Toaster } = await import("./sonner");
  function Preferencia() {
    const { setTheme } = useTheme();
    return (
      <>
        <button onClick={() => setTheme("light")}>Claro</button>
        <button onClick={() => setTheme("dark")}>Escuro</button>
        <button onClick={() => setTheme("system")}>Sistema</button>
      </>
    );
  }
  const tree = (
    <ThemeProvider>
      <Preferencia />
      <Toaster duration={4000} position="top-right" />
    </ThemeProvider>
  );
  const { rerender } = render(tree);
  expect(screen.getByTestId("toast-theme")).toHaveTextContent("dark");
  expect(screen.getByTestId("toast-theme").parentElement).toHaveClass("ag-review");
  expect(screen.getByTestId("toast-theme").parentElement).toHaveAttribute("data-theme", "dark");
  expect(screen.getByTestId("toast-theme")).toHaveAttribute("data-duration", "4000");
  expect(screen.getByTestId("toast-theme")).toHaveAttribute("data-position", "top-right");
  fireEvent.click(screen.getByText("Claro"));
  expect(screen.getByTestId("toast-theme")).toHaveTextContent("light");
  fireEvent.click(screen.getByText("Escuro"));
  expect(screen.getByTestId("toast-theme")).toHaveTextContent("dark");
  fireEvent.click(screen.getByText("Sistema"));
  act(() => onSystemChange?.({ matches: false }));
  expect(screen.getByTestId("toast-theme")).toHaveTextContent("light");
  expect(document.documentElement).toHaveAttribute("data-theme", "light");
  const notification = screen.getByTestId("toast-theme");
  expect(notification.parentElement).toHaveAttribute("data-theme", "light");
  for (const pathname of ["/app/inbox", "/design-agrelli-extra", "/login"]) {
    navigation.pathname = pathname;
    rerender(
      <ThemeProvider>
        <Preferencia />
        <Toaster duration={4000} position="top-right" />
      </ThemeProvider>,
    );
    expect(screen.getByTestId("toast-theme")).toBe(notification);
    expect(notification.parentElement).not.toHaveClass("ag-review");
    expect(notification.parentElement).not.toHaveAttribute("data-theme");
  }
  navigation.pathname = "/design-agrelli";
  rerender(tree);
  expect(screen.getByTestId("toast-theme")).toBe(notification);
  expect(notification.parentElement).toHaveClass("ag-review");
  expect(notification.parentElement).toHaveAttribute("data-theme", "light");
});
