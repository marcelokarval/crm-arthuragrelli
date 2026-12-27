import { spawnSync } from "node:child_process";
import { describe, expect, it } from "vitest";
import { resolveSentryDsn, sentryTransportOptions } from "@/lib/sentry/dsn";

describe("opt-out Sentry respeitado pelo SDK instalado", () => {
  it.each(["off", "false", "0"])("%s não volta a ser DSN pelo fallback do Node", (value) => {
    const options = sentryTransportOptions(resolveSentryDsn(value));
    const child = spawnSync(process.execPath, ["--input-type=commonjs", "-e", `
      const { init, getClient } = require('@sentry/nextjs');
      init({ ...JSON.parse(process.argv[1]), defaultIntegrations: false,
        skipOpenTelemetrySetup: true });
      const client = getClient();
      console.log(JSON.stringify({ enabled: client.getOptions().enabled,
        hasDsn: Boolean(client.getDsn()) }));
    `, JSON.stringify(options)], {
      cwd: process.cwd(),
      env: { PATH: process.env.PATH, NODE_ENV: "test", SENTRY_DSN: value },
      encoding: "utf8",
      timeout: 10_000,
    });
    expect(child.error).toBeUndefined();
    expect(child.status, child.stderr).toBe(0);
    expect(child.stderr).not.toContain("Invalid Sentry Dsn");
    expect(JSON.parse(child.stdout.trim())).toEqual({ enabled: false, hasDsn: false });
  });

  it("mantém habilitado o DSN explícito do operador", () => {
    const dsn = "https://public@example.com/42";
    expect(sentryTransportOptions(resolveSentryDsn(dsn))).toEqual({ dsn, enabled: true });
  });
});
