import { randomUUID } from "node:crypto";
import * as fs from "node:fs";
import * as path from "node:path";

import { test, expect, type Page } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";
import { credenciaisSupabaseDeTeste } from "../../scripts/lib/env-de-teste";

/**
 * RESPONDER "EM CIMA" DE UMA MENSAGEM — pela tela, como o atendente faz.
 *
 * O canal intermediado aceita citação (`replyTo`, recebendo o `wamid`), e o
 * WhatsApp mostra a resposta pendurada na original. Todo o caminho novo é
 * VISUAL — escolher a mensagem, ver a faixa, cancelar, enviar — e nada disso é
 * alcançável por teste de unidade: eles provam que a função existe, não que dá
 * para clicá-la.
 *
 * ─── O que este arquivo cobre, e por que cada caso ──────────────────────────
 *
 * 1. o botão APARECE (é `opacity-0` até o hover; um `hidden` teria feito o
 *    layout pular, e um seletor que só olha o DOM passaria mesmo invisível);
 * 2. escolher mostra a faixa com o trecho citado;
 * 3. o `×` desfaz — sem saída, quem clica por engano fica preso citando;
 * 4. trocar de conversa LIMPA a citação. Este é o caso que mais importa: sem
 *    ele, a resposta sairia citando a mensagem de OUTRO cliente.
 *
 * Não cobre o que sai na rede: se o `replyTo` chegou ao provider é assunto do
 * adapter, e o teste de tela não deve fingir que mede isso.
 */

interface E2ECreds {
  org_id: string;
  password: string;
  users: Record<string, { id: string; email: string; role: string }>;
}

const CREDS_PATH = path.join(process.cwd(), ".e2e-creds.json");
const creds = JSON.parse(fs.readFileSync(CREDS_PATH, "utf8")) as E2ECreds;
const EVIDENCE = path.join(process.cwd(), ".superpowers/evidence");

/**
 * Login simples — e por isso o usuário é o `agent`, nunca o `admin`.
 *
 * `admin` tem MFA obrigatório (doutrina de Auth), então o login dele para em
 * `/login/mfa` e este `waitForURL` nunca resolve. O repo tem um helper próprio
 * para esse caso (`helpers/login-admin.ts`), e ele existe justamente porque a
 * armadilha já pegou gente antes. As demais specs de inbox usam `agent`, que
 * tem o acesso que estes casos precisam.
 */
async function login(page: Page, email: string): Promise<void> {
  await page.goto("/login");
  await page.locator("#email").fill(email);
  await page.locator("#password").fill(creds.password);
  await page.getByRole("button", { name: /entrar/i }).click();
  await page.waitForURL(/\/app\//);
}

// Duas conversas identificáveis, inclusive quando a suíte roda sozinha.
const env = credenciaisSupabaseDeTeste();
if (!["localhost", "127.0.0.1", "[::1]"].includes(new URL(env.url).hostname)) {
  throw new Error("A prova de citação exige Supabase local descartável.");
}
const db = createClient(env.url, env.serviceRole, { auth: { persistSession: false } });
const org = creds.org_id;
const canal = randomUUID();
const conversas = ["Primeira mensagem para citar", "Outra conversa aberta"].map((body) => ({
  contato: randomUUID(), id: randomUUID(), body,
}));

test.beforeAll(async () => {
  await db.from("channel_sessions").insert({
    organization_id: org, id: canal, waha_session_name: `citacao-${canal}`,
    webhook_secret_encrypted: "\\x00", status: "WORKING",
  }).throwOnError();
  for (const { contato, id, body } of conversas) {
    await db.from("contacts").insert({ organization_id: org, id: contato, display_name: `Citação ${id.slice(0, 8)}` }).throwOnError();
    const base = { organization_id: org, channel_session_id: canal, contact_id: contato };
    const agora = new Date().toISOString();
    await db.from("conversations").insert({
      ...base, id, status: "open", assignee_kind: "user", assigned_to_user_id: creds.users.agent!.id,
      last_inbound_at: agora, last_message_at: agora, last_message_preview: body,
    }).throwOnError();
    await db.from("messages").insert({
      ...base, conversation_id: id, body, sent_at: agora, type: "text",
      direction: "inbound", status: "delivered", sent_via: "external_device",
    }).throwOnError();
  }
});

test.afterAll(async () => {
  for (const tabela of ["messages", "conversations"]) {
    await db.from(tabela).delete().eq("organization_id", org).eq("channel_session_id", canal).throwOnError();
  }
  await db.from("contacts").delete().eq("organization_id", org).in("id", conversas.map((c) => c.contato)).throwOnError();
  await db.from("channel_sessions").delete().eq("organization_id", org).eq("id", canal).throwOnError();
});

async function abrirConversa(page: Page, conversa: (typeof conversas)[number]) {
  const item = page.locator(`[data-ui="inbox-list-item"][data-conversation-id="${conversa.id}"]`);
  await item.click();
  await expect(item).toHaveAttribute("aria-current", "true");
  const mensagem = page.getByTestId("chat-thread").getByText(conversa.body, { exact: true });
  await expect(mensagem).toBeVisible();
  return mensagem;
}

async function citar(page: Page) {
  await login(page, creds.users.agent!.email);
  await page.goto("/app/inbox?filter=all");
  const mensagem = await abrirConversa(page, conversas[0]!);
  await mensagem.hover();
  const responder = page.getByTestId("chat-thread").getByRole("button", { name: "Responder a esta mensagem" });
  await expect(responder).toHaveCSS("opacity", "1");
  await responder.click();
  const cancelar = page.getByRole("button", { name: "Cancelar resposta" });
  await expect(cancelar).toBeVisible();
  await expect(cancelar.locator("..")).toContainText(conversas[0]!.body);
  return cancelar;
}

test.describe("responder citando", () => {
  test("o botão de responder revela a faixa, e o × a desfaz", async ({ page }) => {
    const cancelar = await citar(page);
    await page.screenshot({
      path: path.join(EVIDENCE, "responder-citando-faixa.png"),
      fullPage: false,
    });

    await cancelar.click();
    await expect(cancelar).toHaveCount(0);
  });

  test("trocar de conversa LIMPA a citação", async ({ page }) => {
    // Sem isto a resposta sairia citando a mensagem de outro cliente — o pior
    // desfecho possível desta feature, e invisível até acontecer com alguém.
    const cancelar = await citar(page);
    // Troca na mesma tela, sem recarregar e perder o estado do compositor.
    await abrirConversa(page, conversas[1]!);

    await expect(
      cancelar,
      "a citação sobreviveu à troca de conversa",
    ).toHaveCount(0);
  });
});
