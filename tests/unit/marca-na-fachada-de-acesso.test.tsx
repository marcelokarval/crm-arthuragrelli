import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { LinhaDaInstalacao } from "@/lib/branding/resolve";
import type * as ModuloDaOrganizacao from "@/lib/branding/organizacao";
import { resolverMarcaDaOrganizacao } from "@/lib/branding/organizacao";

/**
 * O LOGO NA FACHADA — as telas que existem antes de qualquer sessão.
 *
 * POR QUE ESTE ARQUIVO EXISTE: até esta onda o login renderizava só texto, e
 * `platform_branding.logo_url` não tinha um único leitor no produto. Quem
 * instala o sistema para clientes mostra a marca dele exatamente aqui — é a
 * primeira tela que o cliente do revendedor abre na vida, e a última que alguém
 * lembra de conferir.
 *
 * ── Por que renderizar o LAYOUT, e não a página ───────────────────────────────
 *
 * O `<img>` mora em `app/(public)/layout.tsx` porque são SEIS telas no grupo
 * (login, cadastro, recuperação, redefinição, MFA, códigos de recuperação) e uma
 * cópia por página divergiria na primeira vez que alguém mexesse numa só. O
 * teste segue o código: mede a casca, que é onde a decisão está.
 *
 * ── Por que `renderToStaticMarkup`, e não Testing Library ─────────────────────
 *
 * É um Server Component async: `render()` da Testing Library não sabe esperar a
 * promessa. Chamar a função e renderizar a árvore que ela devolve é o caminho
 * honesto — e mede o HTML de verdade, não a presença do símbolo `logoUrl` no
 * arquivo.
 */

// Apenas a leitura externa é simulada. Resolução, precedência, apresentação
// 08A e emissão de CSS continuam reais, para detectar perda dos overrides.
const marcaDaInstalacao = vi.hoisted(() => vi.fn());
const ambiente = vi.hoisted(() => ({ APP_NAME: "", APP_LOGO_URL: "", APP_ACCENT_HEX: "" }));
vi.mock("@/lib/branding/instalacao", () => ({ marcaDaInstalacao }));
vi.mock("@/lib/env", () => ({ env: ambiente }));
vi.mock("@/lib/branding/organizacao", async (importOriginal) => {
  const real = await importOriginal<typeof ModuloDaOrganizacao>();
  return { ...real, resolverMarcaDaOrganizacao: vi.fn(real.resolverMarcaDaOrganizacao) };
});
// A casca passou a resolver o idioma da interface (ver `IdiomaProvider` no
// próprio layout) e por isso chama `createClient()`, que lê cookies — algo que
// só existe dentro de uma requisição real. Fora do login quase nunca há
// sessão, e o mock reflete exatamente isso: nenhum usuário.
vi.mock("@/lib/supabase/server", () => ({
  createClient: vi.fn(async () => ({
    auth: { getUser: vi.fn(async () => ({ data: { user: null } })) },
  })),
}));

const MARCA: LinhaDaInstalacao = {
  app_name: "Vendas Turbo",
  logo_url: null,
  accent_hex: "#2f6f4e",
};

async function fachada(marca: LinhaDaInstalacao | null): Promise<string> {
  marcaDaInstalacao.mockResolvedValue(marca);
  const { default: PublicLayout } = await import("@/app/(public)/layout");
  return renderToStaticMarkup(await PublicLayout({ children: <p>formulário</p> }));
}

describe("a casca das telas de acesso", () => {
  beforeEach(() => {
    marcaDaInstalacao.mockReset();
    vi.mocked(resolverMarcaDaOrganizacao).mockClear();
    Object.assign(ambiente, { APP_NAME: "", APP_LOGO_URL: "", APP_ACCENT_HEX: "" });
  });

  it("com logo configurado, a fachada o desenha", async () => {
    const html = await fachada({ ...MARCA, logo_url: "https://cdn.exemplo.test/revenda.png" });

    expect(html).toContain('src="https://cdn.exemplo.test/revenda.png"');
    // Legendado com a marca DESTA resolução: é ela que produziu a imagem.
    expect(html).toContain('alt="Vendas Turbo"');
    // Guarda de vacuidade: sem o conteúdo, a asserção de cima poderia estar
    // medindo uma casca que engoliu o formulário de login.
    expect(html).toContain("formulário");
    expect(html).not.toContain("<svg");
  });

  it("sem logo, nenhuma imagem — e nunca um `src` vazio", async () => {
    const html = await fachada(MARCA);

    // `<img src="">` faz o navegador pedir a própria página e desenhar o ícone
    // de imagem quebrada no topo do login. É o estado de fábrica de TODA
    // instalação nova, então o caminho normal não pode ter esse defeito.
    expect(html).not.toContain("<img");
    expect(html).toContain("formulário");
    expect(html).toContain("Vendas Turbo");
    expect(html).not.toContain("<svg");
  });

  it("a fachada resolve a marca SEM organização — é o que `null` declara ali", async () => {
    await fachada(MARCA);

    // O primeiro argumento são os settings do tenant; null garante que a
    // fachada usa apenas instalação/ambiente, mesmo havendo sessão parcial.
    expect(resolverMarcaDaOrganizacao).toHaveBeenCalledExactlyOnceWith(null, MARCA, ambiente);
  });

  it("sem marca explícita, desenha a assinatura AGX 03A acessível e mantém o formulário", async () => {
    const html = await fachada(null);
    expect(html).toContain('viewBox="0 0 561 108"');
    expect(html).toContain('aria-label="AGX Media"');
    expect(html).toContain('data-visual-mode="analytic"');
    expect(html).toContain('data-marca-analitica=""');
    expect(html).toContain("formulário");
    expect(html).not.toContain("<img");
  });

  it("um logo explícito conserva seu nome acessível mesmo sem nome configurado", async () => {
    const html = await fachada({ logo_url: "https://cdn.exemplo.test/logo.png" });
    const resolvida = vi.mocked(resolverMarcaDaOrganizacao).mock.results[0]!.value;
    expect(html).toContain('src="https://cdn.exemplo.test/logo.png"');
    expect(html).toContain(`alt="${resolvida.name}"`);
    expect(html).not.toContain("<svg");
  });

  it("a cor explícita chega ao CSS público nos dois temas sem ganhar contexto de tenant", async () => {
    const html = await fachada(MARCA);
    expect(html).toMatch(/--color-brand:\s*#2f6f4e/);
    expect(html.match(/--color-brand:/g)).toHaveLength(2);
    expect(html).toContain('[data-marca-analitica]');
    expect(html).toContain('html[data-theme="dark"]');
    expect(html).not.toContain('[data-marca-org]');
    expect(html).toContain("formulário");
  });

  it("sem linha da instalação, preserva nome/logo/cor explícitos do ambiente", async () => {
    Object.assign(ambiente, { APP_NAME: "Marca de fallback", APP_LOGO_URL: "https://cdn.exemplo.test/env.png", APP_ACCENT_HEX: "#2f6f4e" });
    const html = await fachada(null);
    expect(html).toContain('alt="Marca de fallback"');
    expect(html).toContain('src="https://cdn.exemplo.test/env.png"');
    expect(html).toMatch(/--color-brand:\s*#2f6f4e/);
    expect(html).not.toContain("<svg");
  });

  it("a instalação vence o ambiente por campo, preservando o logo quando vem do ambiente", async () => {
    Object.assign(ambiente, { APP_NAME: "Nome antigo", APP_LOGO_URL: "https://cdn.exemplo.test/env.png", APP_ACCENT_HEX: "#155eef" });
    const html = await fachada(MARCA);
    expect(html).toContain('alt="Vendas Turbo"');
    expect(html).toContain('src="https://cdn.exemplo.test/env.png"');
    expect(html).toMatch(/--color-brand:\s*#2f6f4e/);
    expect(html).not.toContain("Nome antigo");
  });
});
