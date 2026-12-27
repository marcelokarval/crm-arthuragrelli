// @vitest-environment node
import { expect, it, vi } from "vitest";
// Qualquer import acidental de bootstrap/cliente/env torna a coleta deste teste vermelha.
vi.mock("./agrelli-journey-operational-bootstrap", () => {
  throw new Error("bootstrap import forbidden");
});
vi.mock("../lib/supabase/admin-client", () => {
  throw new Error("client import forbidden");
});
vi.mock("../lib/env", () => {
  throw new Error("env import forbidden");
});
import { runJourneyOperationalCli } from "./agrelli-journey-operational";
const id = "10000000-0000-4000-8000-000000000001";
it.each(["exclusive_pg_harness", "shared_local_fixture_tenant"])(
  "planeja %s sem IO/configuração/autoridade",
  async (target) => {
    const output = vi.fn();
    const fetch = vi.spyOn(globalThis, "fetch").mockRejectedValue(new Error("network forbidden"));
    try {
      expect(
        await runJourneyOperationalCli(
          ["--dry-run", "--target", target, "--fixture-id", id, "--with-saved-view-limits"],
          output,
        ),
      ).toBe(0);
      expect(JSON.parse(output.mock.calls[0]![0])).toMatchObject({
        mode: "dry_run",
        requested_target_kind: target,
        fixture_id: id,
        saved_view_limits: { max_pending_reservations: 8, max_pending_operations: 8, max_views: 4 },
      });
      expect(output.mock.calls[0]![0]).not.toContain("approved_target");
      expect(fetch).not.toHaveBeenCalled();
    } finally {
      fetch.mockRestore();
    }
  },
);
it("recusa apply inclusive com metadados falsos sem ecoar argumentos", async () => {
  const output = vi.fn();
  expect(await runJourneyOperationalCli(["--apply", "--approval", "private-secret"], output)).toBe(
    1,
  );
  expect(output).toHaveBeenCalledExactlyOnceWith('{"error":"approval_unavailable"}');
});
it.each(
  [
    [],
    ["--target", "production"],
    ["--password", "private-secret"],
    [
      "--target",
      "exclusive_pg_harness",
      "--fixture-id",
      id,
      "--target",
      "shared_local_fixture_tenant",
    ],
    ["--target", "exclusive_pg_harness", "--fixture-id", id, "--apply=false"],
  ].map((argv) => [argv]),
)("recusa argumentos desconhecidos/malformados: %j", async (argv) => {
  const output = vi.fn();
  expect(await runJourneyOperationalCli(argv, output)).toBe(1);
  expect(output).toHaveBeenCalledExactlyOnceWith('{"error":"invalid_options"}');
});
