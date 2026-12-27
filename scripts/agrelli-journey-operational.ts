/** CLI de planejamento T13. Não importa bootstrap/env/client; --apply é sempre recusado. */
import {
  runJourneyBrowserFixture,
  type JourneyFixtureDependencies,
} from "./agrelli-journey-browser-fixture";
import { z } from "zod";

const targetSchema = z.enum(["exclusive_pg_harness", "shared_local_fixture_tenant"]);
export async function runJourneyOperationalCli(
  argv: readonly string[],
  output: (text: string) => void = (text) => {
    process.stdout.write(`${text}\n`);
  },
): Promise<number> {
  // Nem flags/metadados bem-formados podem conferir autoridade a uma CLI autônoma.
  if (argv.includes("--apply")) {
    output(JSON.stringify({ error: "approval_unavailable" }));
    return 1;
  }
  try {
    const values = new Map<string, string>();
    let limits = false;
    let dryRun = false;
    for (let i = 0; i < argv.length; i++) {
      const arg = argv[i]!;
      if (arg === "--dry-run" && !dryRun) {
        dryRun = true;
        continue;
      }
      if (arg === "--with-saved-view-limits" && !limits) {
        limits = true;
        continue;
      }
      if (!["--target", "--fixture-id"].includes(arg) || values.has(arg))
        throw new Error("invalid");
      const next = argv[++i];
      if (!next || next.startsWith("--")) throw new Error("invalid");
      values.set(arg, next);
    }
    const target = targetSchema.parse(values.get("--target"));
    const fixtureId = z.uuid().parse(values.get("--fixture-id"));
    const plan = await runJourneyBrowserFixture(
      {
        argv: [],
        fixtureId,
        requested_target_kind: target,
        parameters: { window_ms: 60000, run_ttl_ms: 3600000, cursor_ttl_ms: 60000 },
        ...(limits
          ? {
              saved_view_limits: {
                configuration_version: "journey.browser-fixture.saved-views.v1" as const,
                max_pending_reservations: 8 as const,
                max_pending_operations: 8 as const,
                max_views: 4 as const,
              },
            }
          : {}),
      },
      {} as JourneyFixtureDependencies,
    );
    output(JSON.stringify(plan, null, 4));
    return 0;
  } catch {
    output(JSON.stringify({ error: "invalid_options" }));
    return 1;
  }
}
// O manifest é CommonJS; pnpm exec tsx usa esta guarda, também usada por cortar-release.ts.
if (typeof require !== "undefined" && typeof module !== "undefined" && require.main === module) {
  void runJourneyOperationalCli(process.argv.slice(2)).then((code) => {
    process.exitCode = code;
  });
}
