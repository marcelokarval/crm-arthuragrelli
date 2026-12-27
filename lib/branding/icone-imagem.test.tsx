// @vitest-environment node
import fs from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";

import { DEFAULT_APP_NAME } from "@/lib/branding";
import { PNG_AGX } from "./icone-agx-assets";
const PNG_03A = PNG_AGX.light;
import { iconeEhDoProduto, nomeDaMetadata, renderizarIcone } from "./icone-imagem";
import type { MarcaDeSaida } from "./saida";

const fixture = vi.hoisted(() => ({ marca: {} as MarcaDeSaida }));
vi.mock("./saida", () => ({ marcaDaSaida: vi.fn(async () => fixture.marca) }));

const produto: MarcaDeSaida = {
  nome: DEFAULT_APP_NAME,
  logoUrl: null,
  accent: "#155EEF",
  accentFg: "#FFFFFF",
  origens: { nome: "padrao", cor: "padrao" },
};

function dimensoes(bytes: Buffer) {
  expect(bytes.subarray(0, 8)).toEqual(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
  return [bytes.readUInt32BE(16), bytes.readUInt32BE(20)];
}

afterEach(() => vi.unstubAllGlobals());

describe("ícones de instalação 03A e marcas configuradas", () => {
  it.each([16, 32, 48, 64, 180, 192, 512] as const)(
    "serve PNG aprovado real %ipx",
    async (lado) => {
      const response = renderizarIcone(produto, lado);
      expect(response.headers.get("content-type")).toBe("image/png");
      expect(response.headers.get("cache-control")).toBe(
        "public, max-age=60, stale-while-revalidate=600",
      );
      const bytes = Buffer.from(await response.arrayBuffer());
      expect(dimensoes(bytes)).toEqual([lado, lado]);
      expect(bytes).toEqual(Buffer.from(PNG_03A[lado], "base64"));
    },
  );

  it("Agrelli Local recebe PNG 03A aprovado mesmo com a antiga cor da instalação", async () => {
    const marca = { ...produto, nome: "Agrelli Local", accent: "#2f6f4e", origens: { nome: "instalacao", cor: "instalacao" } };
    expect(nomeDaMetadata(marca)).toBe("AGX Media");
    const bytes = Buffer.from(await renderizarIcone(marca, 32).arrayBuffer());
    expect(bytes).toEqual(Buffer.from(PNG_03A[32], "base64"));
    expect(iconeEhDoProduto({ ...marca, logoUrl: "https://example.invalid/custom.svg" })).toBe(false);
  });
  it("preserva nome e logo explícitos, inclusive nome igual ao fallback", () => {
    expect(nomeDaMetadata(produto)).toBe("AGX Media");
    for (const marca of [
      { ...produto, nome: "Acme", origens: { nome: "instalacao", cor: "padrao" } },
      { ...produto, origens: { nome: "ambiente", cor: "padrao" } },
      { ...produto, logoUrl: "https://example.invalid/logo.png" },
    ]) {
      expect(iconeEhDoProduto(marca)).toBe(false);
      expect(nomeDaMetadata(marca)).toBe(marca.nome);
    }
  });

  it("renderiza override sem buscar logo remoto e volta à 03A após troca", async () => {
    const fetchLocal = globalThis.fetch;
    const fetch = vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
      // Satori inicializa WASM embutido via data:, que não consulta a rede.
      if (!String(input).startsWith("data:"))
        return Promise.reject(new Error("ícone não deve consultar rede"));
      return fetchLocal(input, init);
    });
    vi.stubGlobal("fetch", fetch);
    const marca = { ...produto, nome: "Ótimo CRM", logoUrl: "http://127.0.0.1/logo" };
    const response = renderizarIcone(marca, 192);
    const bytes = Buffer.from(await response.arrayBuffer());
    expect(dimensoes(bytes)).toEqual([192, 192]);
    expect(bytes).not.toEqual(Buffer.from(PNG_03A[192], "base64"));
    expect(fetch.mock.calls.every(([input]) => String(input).startsWith("data:"))).toBe(true);
    const restored = Buffer.from(await renderizarIcone(produto, 192).arrayBuffer());
    expect(restored).toEqual(Buffer.from(PNG_03A[192], "base64"));
  });

  it("cor de UI não altera o favicon 03A aprovado", async () => {
    const marca = {
      ...produto,
      accent: "#ffcc00",
      accentFg: "#000000",
      origens: { nome: "padrao", cor: "instalacao" },
    };
    expect(iconeEhDoProduto(marca)).toBe(true);
    const bytes = Buffer.from(await renderizarIcone(marca, 64).arrayBuffer());
    expect(dimensoes(bytes)).toEqual([64, 64]);
    expect(bytes).toEqual(Buffer.from(PNG_03A[64], "base64"));
  });

  it("manifest anuncia os tamanhos efetivamente respondidos pelas rotas", async () => {
    fixture.marca = produto;
    const { default: manifest } = await import("@/app/manifest");
    const { GET } = await import("@/app/brand-icon/[size]/route");
    const data = await manifest();
    expect(data.name).toBe("AGX Media");
    for (const icon of data.icons ?? []) {
      const size = icon.src.split("/").at(-1)!;
      const response = await GET(new Request("http://example.invalid" + icon.src), {
        params: Promise.resolve({ size }),
      });
      const bytes = Buffer.from(await response.arrayBuffer());
      const [width, height] = dimensoes(bytes);
      expect(icon.sizes).toBe(`${width}x${height}`);
      // O manifest usa o propósito padrão da Web App Manifest quando omitido.
      expect(icon.purpose ?? "any").toBe("any");
    }
    fixture.marca = { ...produto, nome: "Acme CRM" };
    expect((await manifest()).name).toBe("Acme CRM");
    expect(
      (
        await GET(new Request("http://example.invalid/brand-icon/9999"), {
          params: Promise.resolve({ size: "9999" }),
        })
      ).status,
    ).toBe(404);
  });

  it("ícones usam só a marca da instalação e permanecem dinâmicos", () => {
    for (const arquivo of [
      "app/icon.tsx",
      "app/apple-icon.tsx",
      "app/brand-icon/[size]/route.ts",
      "app/manifest.ts",
    ]) {
      const source = fs.readFileSync(arquivo, "utf8");
      expect(source).toContain('export const dynamic = "force-dynamic"');
      expect(source).toContain("marcaDaSaida(null)");
    }
  });
});

 it.each([16, 32, 48, 64, 180, 192, 512] as const)("favicon dark aprovado %ipx", async (size) => {
 const bytes = Buffer.from(await renderizarIcone(produto, size, "dark").arrayBuffer());
 expect(bytes).toEqual(Buffer.from(PNG_AGX.dark[size], "base64"));
 expect(dimensoes(bytes)).toEqual([size,size]);
 });
