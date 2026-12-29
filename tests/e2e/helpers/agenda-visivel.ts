import { expect, type Page } from "@playwright/test";

export async function esperarAgendaVisivel(page: Page, timeout?: number) {
  // Durante o streaming, a cópia oculta pode sobreviver à tela visível.
  // Reavalie a ausência de uma segunda ocorrência e a visibilidade em main
  // na mesma consulta, inclusive quando a duplicata está fora de main.
  const segundaAgenda = page.getByTestId("tela-agenda").nth(1);
  const documento = page.locator("html").filter({ hasNot: segundaAgenda });
  await expect(documento.getByRole("main").getByTestId("tela-agenda")).toBeVisible({ timeout });
}
