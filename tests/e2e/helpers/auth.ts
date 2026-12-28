/**
 * Helpers dos specs de auth E2E: leitura de e-mails reais no Mailpit do
 * Supabase local + parsing do link /auth/confirm dos templates.
 */
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";

const MAILPIT_URL = process.env.MAILPIT_URL ?? "http://127.0.0.1:54324";

/** Parser mínimo de .env.local (os specs rodam fora do runtime Next). */
export function loadEnvLocal(): Record<string, string> {
  const out: Record<string, string> = {};
  try {
    const raw = readFileSync(join(process.cwd(), ".env.local"), "utf-8");
    for (const line of raw.split("\n")) {
      const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
      if (m) out[m[1]!] = m[2]!.replace(/^["']|["']$/g, "");
    }
  } catch {
    // sem .env.local — caller decide se é fatal
  }
  return out;
}

export function uniqueEmail(prefix: string): string {
  return `e2e-${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}@deskcomm.test`;
}

interface MailpitSearchResult {
  messages: { ID: string; Subject: string }[];
}

/**
 * Aguarda um e-mail para `to` cujo assunto contenha `subjectPart` e devolve o
 * HTML da mensagem mais recente.
 */
export async function waitForEmail(
  to: string,
  subjectPart: string,
  timeoutMs = 30_000,
): Promise<string> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    const res = await fetch(
      `${MAILPIT_URL}/api/v1/search?query=${encodeURIComponent(`to:${to}`)}`,
    );
    if (res.ok) {
      const data = (await res.json()) as MailpitSearchResult;
      const msg = data.messages?.find((m) => m.Subject.includes(subjectPart));
      if (msg) {
        const msgRes = await fetch(`${MAILPIT_URL}/api/v1/message/${msg.ID}`);
        const body = (await msgRes.json()) as { HTML: string; Text: string };
        return body.HTML || body.Text;
      }
    }
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error(`email para ${to} com assunto contendo "${subjectPart}" não chegou em ${timeoutMs}ms`);
}

/** Segue o endereço entregue pelo GoTrue. Corrigi-lo aqui esconderia erros de configuração. */
export function extractAuthConfirmLink(html: string, baseUrl: string, tipo: "signup" | "recovery"): string {
  // O Playwright executa este helper no Node. O fragmento não executa scripts
  // nem carrega recursos e o parser já decodifica as entidades do atributo.
  const { JSDOM } = createRequire(join(process.cwd(), "package.json"))("jsdom") as {
    JSDOM: { fragment(source: string): DocumentFragment };
  };
  const rotulo = tipo === "signup" ? "Confirmar e-mail" : "Redefinir senha";
  const botoes = Array.from(JSDOM.fragment(html).querySelectorAll("a"))
    .filter((a) => a.textContent.trim() === rotulo);
  const href = botoes.length === 1 ? botoes[0]?.getAttribute("href") : null;
  // Não incluir o link no erro, mesmo quando o endereço não pode ser analisado.
  const invalido = new Error(`Link de ${tipo} inválido no e-mail.`);
  if (!href || !URL.canParse(href)) throw invalido;
  const url = new URL(href);
  const tipos = url.searchParams.getAll("type");
  const tokens = url.searchParams.getAll("token_hash");
  if (url.origin !== new URL(baseUrl).origin || url.username || url.password ||
      url.pathname !== "/auth/confirm" || tipos.length !== 1 || tipos[0] !== tipo ||
      tokens.length !== 1 || !tokens[0]?.trim()) throw invalido;
  return href;
}
