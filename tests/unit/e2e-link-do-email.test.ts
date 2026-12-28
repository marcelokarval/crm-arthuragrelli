import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { extractAuthConfirmLink } from "../e2e/helpers/auth";

const origem = "http://localhost:3001";
const email = (href: string) => `<a href="${href.replaceAll("&", "&amp;")}">Confirmar e-mail</a>`;

describe("link real recebido no Mailpit", () => {
  for (const [tipo, template, rotulo] of [
    ["signup", "confirmation", "Confirmar e-mail"],
    ["recovery", "recovery", "Redefinir senha"],
  ] as const) {
    const href = `${origem}/auth/confirm?type=${tipo}&token_hash=exemplo&extra=a%20b`;
    const botao = `<a href="${href}">${rotulo}</a>`;
    const errado = `<a href="${origem}/login">${rotulo}</a>`;
    it(`preserva o destino do botão de ${tipo} no template real`, () => {
      const html = readFileSync(`supabase/templates/${template}.html`, "utf8")
        .replaceAll("{{ .RedirectTo }}", `${origem}/auth/confirm?type=${tipo}`)
        .replaceAll("{{ .TokenHash }}", "exemplo&amp;extra=a%20b");
      expect(extractAuthConfirmLink(html, origem, tipo)).toBe(href);
    });
    it.each([
      `<!-- ${botao} -->${errado}`,
      `<a data-href="${href}" href="${origem}/login">${rotulo}</a>`,
      `<a href="${href}">Ajuda</a>${errado}`,
      `${botao}${errado}`,
    ])(`recusa um falso destino de ${tipo} (caso %#)`, (html) => {
      expect(() => extractAuthConfirmLink(html, origem, tipo)).toThrow(`Link de ${tipo} inválido no e-mail.`);
    });
  }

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
