import { describe, expect, it } from "vitest";
import { extractAuthConfirmLink } from "../e2e/helpers/auth";

const origem = "http://localhost:3001";
const email = (href: string) => `<a href="${href.replaceAll("&", "&amp;")}">Confirmar</a>`;

describe("link real recebido no Mailpit", () => {
  it.each(["signup", "recovery"] as const)("preserva o destino de %s", (tipo) => {
    const href = `${origem}/auth/confirm?type=${tipo}&token_hash=exemplo&extra=a%20b`;
    expect(extractAuthConfirmLink(email(href), origem, tipo)).toBe(href);
  });

  it.each([
    "http://127.0.0.1:3001/auth/confirm?type=signup&token_hash=exemplo",
    "http://localhost:3020/auth/confirm?type=signup&token_hash=exemplo",
    "https://localhost:3001/auth/confirm?type=signup&token_hash=exemplo",
    `${origem}/login?type=signup&token_hash=exemplo`,
    `${origem}/auth/confirm?type=recovery&token_hash=exemplo`,
    `${origem}/auth/confirm?type=signup&type=recovery&token_hash=exemplo`,
    `${origem}/auth/confirm?token_hash=exemplo`,
    `${origem}/auth/confirm?type=signup&token_hash=`,
    `${origem}/auth/confirm?type=signup&token_hash=exemplo&token_hash=outro`,
    `${origem}&token_hash=exemplo`,
  ])("recusa destino incorreto sem imprimir o endereço (caso %#)", (href) => {
    expect(() => extractAuthConfirmLink(email(href), origem, "signup")).toThrow(/^Link de signup inválido no e-mail\.$/);
  });
});
