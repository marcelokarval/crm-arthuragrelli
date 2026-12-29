import { expect, type Page } from "@playwright/test";

export async function esperarAgendaVisivel(page: Page, timeout?: number) {
  // Durante o streaming, uma cópia oculta pode coexistir fora do main.
  // Espere a tela do usuário e, antes de interagir com os controles da página,
  // exija que a cópia transitória tenha saído do DOM.
  const agenda = page.getByTestId("tela-agenda");
  await expect(page.getByRole("main").getByTestId("tela-agenda")).toBeVisible({ timeout });
  await expect(agenda).toHaveCount(1, { timeout });
}
