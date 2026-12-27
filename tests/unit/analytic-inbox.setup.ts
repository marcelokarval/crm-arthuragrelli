import { afterEach, beforeEach, expect, vi } from "vitest";
import { cleanup } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";

// Apenas transporte unitário. Sem env local, cliente Supabase, seeds,
// microfone físico ou rede. Leituras de montagem têm respostas sintéticas
// fechadas; qualquer outra chamada é um erro do teste, mesmo se a UI a capturar.
const denied = vi.hoisted(() => [] as string[]);
const forbid = vi.hoisted(() => (method: string) => {
  denied.push(method);
  throw new Error("Transporte não autorizado no teste");
});
vi.mock("@/lib/api/client", () => ({
  apiClient: {
    get: async (path: string) => {
      if (path === "/api/v1/message-templates") return { data: [] };
      if (path.startsWith("/api/v1/contacts?")) return { data: [], meta: { has_more: false } };
      if (path === "/api/v1/conversations/conv-1/draft-reply" ||
          path === "/api/v1/conversations/synthetic-conversation/draft-reply") {
        return { data: { drafts: [] } };
      }
      return forbid("GET inesperado");
    },
    post: () => forbid("POST"),
    put: () => forbid("PUT"),
    patch: () => forbid("PATCH"),
    delete: () => forbid("DELETE"),
  },
}));
vi.stubGlobal("fetch", () => forbid("fetch"));
vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
Object.defineProperty(URL, "createObjectURL", { configurable: true, value: () => "blob:synthetic" });
Object.defineProperty(URL, "revokeObjectURL", { configurable: true, value: () => {} });
Object.defineProperty(window, "matchMedia", {
  configurable: true,
  value: (media: string) => ({
    media, matches: false, onchange: null,
    addEventListener() {}, removeEventListener() {},
    addListener() {}, removeListener() {}, dispatchEvent: () => false,
  }),
});
beforeEach(() => { denied.length = 0; });
afterEach(() => {
  cleanup();
  expect(denied, "Não permitir rede nem escrita silenciosa").toEqual([]);
});
