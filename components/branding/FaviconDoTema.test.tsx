import { render, cleanup } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { FaviconDoTema } from "./FaviconDoTema";
const state = vi.hoisted(() => ({ theme: "light", path: "/app/inbox" }));
vi.mock("@/lib/theme", () => ({ useTheme: () => ({ resolvedTheme: state.theme }) }));
vi.mock("next/navigation", () => ({ usePathname: () => state.path }));
afterEach(cleanup);
it("mantém um único favicon, acompanha tema/rota e limpa ao desmontar", () => {
 const view = render(<FaviconDoTema />);
 const links = () => document.head.querySelectorAll<HTMLLinkElement>('[data-ui="theme-favicon"]');
 expect(links()).toHaveLength(1);
 expect(links()[0]?.href).toContain("theme=light");
 state.theme = "dark"; view.rerender(<FaviconDoTema />);
 expect(links()).toHaveLength(1); expect(links()[0]?.href).toContain("theme=dark");
 state.path = "/app/settings"; view.rerender(<FaviconDoTema />);
 expect(links()).toHaveLength(1); expect(links()[0]?.href).toContain("theme=dark");
 view.unmount(); expect(links()).toHaveLength(0);
});
