// @vitest-environment node
import { expect, it, vi } from "vitest";
const sdk = vi.hoisted(() => ({ createClient: vi.fn(() => ({ synthetic: true })) }));
vi.mock("@supabase/supabase-js", () => sdk);
// Nunca importar a validação real de ambiente ou ler credenciais.
vi.mock("@/lib/env", () => ({
  env: {
    NEXT_PUBLIC_SUPABASE_URL: "http://localhost:1",
    SUPABASE_SERVICE_ROLE_KEY: "synthetic-key-only",
  },
}));
import { createAdminClientWithCredentials } from "./admin-client";
import { createAdminClient } from "./admin";
it("factory canônica conserva flags de Auth/header sem ambiente ou singleton próprio", () => {
  sdk.createClient.mockClear();
  createAdminClientWithCredentials("http://localhost:2", "synthetic-explicit-key");
  createAdminClientWithCredentials("http://localhost:3", "synthetic-other-key");
  expect(sdk.createClient).toHaveBeenCalledTimes(2);
  expect(sdk.createClient).toHaveBeenNthCalledWith(
    1,
    "http://localhost:2",
    "synthetic-explicit-key",
    {
      auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false },
      global: { headers: { "X-Client-Info": "deskcomm-crm/admin" } },
    },
  );
});
it("admin existente preserva singleton e usa a mesma factory/flags", () => {
  sdk.createClient.mockClear();
  const first = createAdminClient();
  expect(createAdminClient()).toBe(first);
  expect(sdk.createClient).toHaveBeenCalledExactlyOnceWith(
    "http://localhost:1",
    "synthetic-key-only",
    {
      auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false },
      global: { headers: { "X-Client-Info": "deskcomm-crm/admin" } },
    },
  );
});
