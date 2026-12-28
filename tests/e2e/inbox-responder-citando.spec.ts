import { randomUUID } from "node:crypto";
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

const email = `citacao-${randomUUID()}@invariant.test`;
const password = `Local-${randomUUID()}!`;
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
async function login(page: Page): Promise<void> {
  await page.goto("/login");
  await page.locator("#email").fill(email);
  await page.locator("#password").fill(password);
  await page.getByRole("button", { name: /entrar/i }).click();
  await page.waitForURL(/\/app\//);
}

// Duas conversas identificáveis, inclusive quando a suíte roda sozinha.
const env = credenciaisSupabaseDeTeste();
if (!["localhost", "127.0.0.1", "[::1]"].includes(new URL(env.url).hostname)) {
  throw new Error("A prova de citação exige Supabase local descartável.");
}
const db = createClient(env.url, env.serviceRole, { auth: { persistSession: false } });
let org: string | undefined;
let agente: string | undefined;
const canal = randomUUID();
const conversas = ["Primeira mensagem para citar", "Outra conversa aberta"].map((body) => ({
  contato: randomUUID(), id: randomUUID(), body,
}));

test.beforeAll(async () => {
  // Uma organização própria também isola os eventos gerados pelos triggers.
  const conta = await db.auth.admin.createUser({ email, password, email_confirm: true });
  if (conta.error) throw conta.error;
  agente = conta.data.user.id;
  const empresa = await db.from("organizations").insert({
    slug: `citacao-${canal}`, display_name: "Citação local", legal_name: "Citação local",
    onboarded_at: new Date().toISOString(),
  }).select("id").single().throwOnError();
  org = empresa.data.id;
  await db.from("user_organizations").insert({
    organization_id: org, user_id: agente, role: "agent", accepted_at: new Date().toISOString(),
  }).throwOnError();
  await db.from("channel_sessions").insert({
    organization_id: org, id: canal, waha_session_name: `citacao-${canal}`,
    webhook_secret_encrypted: "\\x00", status: "WORKING",
  }).throwOnError();
  for (const { contato, id, body } of conversas) {
    await db.from("contacts").insert({ organization_id: org, id: contato, display_name: `Citação ${id.slice(0, 8)}` }).throwOnError();
    const base = { organization_id: org, channel_session_id: canal, contact_id: contato };
    const agora = new Date().toISOString();
    await db.from("conversations").insert({
      ...base, id, status: "open", assignee_kind: "user", assigned_to_user_id: agente,
      last_inbound_at: agora, last_message_at: agora, last_message_preview: body,
    }).throwOnError();
    await db.from("messages").insert({
      ...base, conversation_id: id, body, sent_at: agora, type: "text",
      direction: "inbound", status: "delivered", sent_via: "external_device",
    }).throwOnError();
  }
  const eventos = await db.from("event_log").select("id", { count: "exact", head: true })
    .eq("organization_id", org).eq("event_type", "message.received").throwOnError();
  expect(eventos.count).toBe(conversas.length);
});

test.afterAll(async () => {
  try {
    if (org) {
      await db.from("organizations").delete().eq("id", org).select("id").single().throwOnError();
      const restantes = await db.from("event_log").select("id", { count: "exact", head: true })
        .eq("organization_id", org).throwOnError();
      expect(restantes.count).toBe(0);
    }
  } finally {
    if (agente) {
      const { error } = await db.auth.admin.deleteUser(agente);
      if (error) throw error;
    }
  }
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
  await login(page);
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
