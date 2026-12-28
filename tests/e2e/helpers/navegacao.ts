import { expect, type Page } from "@playwright/test";

export const sidebar = (page: Page) => page.getByRole("navigation", { name: "Módulos", exact: true });

/** O módulo da rota já vem aberto. Um clique incondicional fecharia os destinos. */
export async function expandirModulo(page: Page, nome: string) {
  const botao = sidebar(page).getByRole("button", { name: nome, exact: true });
  await expect(botao).toBeVisible();
  if ((await botao.getAttribute("aria-expanded")) === "false") await botao.click();
  await expect(botao).toHaveAttribute("aria-expanded", "true");
  return sidebar(page).locator('[data-ui="analytic-sidebar-module"]').filter({
    has: page.getByRole("button", { name: nome, exact: true }),
  });
}
