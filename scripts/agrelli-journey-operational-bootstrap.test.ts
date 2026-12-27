// @vitest-environment node
import { createHash } from "node:crypto";
import { expect, it, vi } from "vitest";
vi.mock("../lib/env", () => {
  throw new Error("env module forbidden");
});
vi.mock("../lib/supabase/admin-client", () => {
  throw new Error("real client forbidden");
});
const pgMock = vi.hoisted(() => ({ make: vi.fn<() => object>() }));
vi.mock("pg", () => ({
  default: {
    Client: class {
      constructor() {
        return pgMock.make();
      }
    },
  },
}));
import {
  JourneyFixtureFailure,
  type JourneyFixtureReceipt,
} from "./agrelli-journey-browser-fixture";
import {
  bootstrapAuthorizedJourneyFixture,
  JOURNEY_BOOTSTRAP_SOURCES,
  JOURNEY_PACKET_PATH,
  type JourneyBootstrapOptions,
  type JourneyBootstrapConnection,
  type JourneyBootstrapIO,
  type JourneyTrustedApproval,
  type TrustedJourneyApprovalSource,
} from "./agrelli-journey-operational-bootstrap";
const digest = (v: string) => createHash("sha256").update(v).digest("hex");
const syntheticSource = (p: string) => `synthetic-only:${p}`;
function setup() {
  const options: JourneyBootstrapOptions = {
    fixtureId: "10000000-0000-4000-8000-000000000001",
    requested_target_kind: "shared_local_fixture_tenant",
    parameters: { window_ms: 60000, run_ttl_ms: 3600000, cursor_ttl_ms: 60000 },
    saved_view_limits: {
      configuration_version: "journey.browser-fixture.saved-views.v1",
      max_pending_reservations: 8,
      max_pending_operations: 8,
      max_views: 4,
    },
  };
  const manifest = Object.fromEntries(
    JOURNEY_BOOTSTRAP_SOURCES.map((p) => [p, digest(syntheticSource(p))]),
  );
  const approval: JourneyTrustedApproval = {
    environment: {
      approved_target: {
        kind: "shared_local_fixture_tenant",
        human_approval_id: "unit-only-not-human-approval",
        approved_packet_sha256: digest(syntheticSource(JOURNEY_PACKET_PATH)),
        fixture_id: options.fixtureId,
        organization_slug: `journey-browser-${options.fixtureId}`,
        isolation_exception: "shared_app_auth_database",
        retention: "complete_and_partial_fixture_state",
      },
      environment_id: "unit-only-environment",
      app_origin: "http://localhost:2",
      auth_origin: "http://127.0.0.1:3",
      database: { host: "127.0.0.1", port: 4, name: "synthetic" },
    },
    packet_sha256: digest(syntheticSource(JOURNEY_PACKET_PATH)),
    source_sha256: manifest,
    fixture_password: "unit-only-private-password",
    runtime_login: "runtime",
    owner_login: "owner",
    schema_readback: {
      evidence_id: "unit-only-readback",
      environment_id: "unit-only-environment",
      migration_sha256: Object.fromEntries(
        Object.entries(manifest).filter(([p]) => p.startsWith("supabase/migrations/")),
      ),
      expected_definitions_verified: true,
    },
  };
  const order: string[] = [];
  const connection = (kind: string) => ({
    connectionParameters: { host: "127.0.0.1", port: 4, database: "synthetic" },
    query: vi.fn(async (sql: string) => {
      order.push(`${kind}:${sql}`);
      if (sql.includes("session_user"))
        return {
          rows: [{ login: kind, current_role: kind, database: "synthetic", version: 150000 }],
        };
      if (sql.includes("as present")) return { rows: [{ present: true }] };
      if (sql.includes("as allowed")) return { rows: [{ allowed: true }] };
      if (sql.includes("current_user::text")) return { rows: [{ current_role: "agrelli_worker" }] };
      return { rows: [] };
    }),
    close: vi.fn(async () => {
      order.push(`${kind}:close`);
    }),
  });
  const runtime = connection("runtime");
  const owner = connection("owner");
  const env = {
    NEXT_PUBLIC_SUPABASE_URL: "http://127.0.0.1:3",
    SUPABASE_SERVICE_ROLE_KEY: "unit-only-service-key",
    SUPABASE_DB_URL: "postgresql://runtime:unit-runtime-password@127.0.0.1:4/synthetic",
    SUPABASE_DB_ADMIN_URL: "postgresql://owner:unit-owner-password@127.0.0.1:4/synthetic",
  };
  const receipt: JourneyFixtureReceipt = {
    mode: "applied",
    requested_target_kind: options.requested_target_kind,
    approved_target: approval.environment.approved_target,
    fixture_id: options.fixtureId,
    organization_id: options.fixtureId,
    organization_slug: `journey-browser-${options.fixtureId}`,
    funnel_version_id: options.fixtureId,
    saved_view_limits: options.saved_view_limits,
    retention: "explicit_T13_authorization_required",
    planned_counts: { identities: 2, entries: 2, destinations: 1, events: 2 },
    attempted: ["organization", "verify"],
    completed: ["organization", "verify"],
  };
  const io: JourneyBootstrapIO = {
    readSource: vi.fn(async (p) => {
      order.push("source");
      return syntheticSource(p);
    }),
    readEnvironment: vi.fn(() => {
      order.push("environment");
      return env;
    }),
    connect: vi.fn(async (url) => {
      order.push("connect");
      return url === env.SUPABASE_DB_URL ? runtime : owner;
    }),
    createAdmin: vi.fn(async () => {
      order.push("admin");
      return {} as never;
    }),
    runner: vi.fn(async (_opts, context) => {
      order.push("runner");
      const acquired = await context.connectOwner();
      await acquired.query("fixture-operation-unit-only");
      acquired.release();
      return receipt;
    }),
  };
  const source: TrustedJourneyApprovalSource = {
    authorize: vi.fn(async () => {
      order.push("authorize");
      return approval;
    }),
  };
  return { options, approval, order, runtime, owner, env, receipt, io, source };
}
it("nega antes de IO quando não há capability ou quando há apenas JSON de aprovação", async () => {
  const f = setup();
  for (const source of [undefined, f.approval as unknown as TrustedJourneyApprovalSource])
    await expect(bootstrapAuthorizedJourneyFixture(f.options, source, f.io)).rejects.toMatchObject({
      code: "approval_unavailable",
    });
  expect(f.order).toEqual([]);
});
it.each(["null", "throw"])("recusa trusted source %s sem IO nem leaks", async (mode) => {
  const f = setup();
  vi.mocked(f.source.authorize).mockImplementation(async () => {
    if (mode === "throw") throw new Error(f.env.SUPABASE_DB_ADMIN_URL);
    return null;
  });
  await expect(bootstrapAuthorizedJourneyFixture(f.options, f.source, f.io)).rejects.toMatchObject({
    message: "approval_unavailable",
  });
  expect(f.order).toEqual([]);
});
it("nega opções inválidas antes de perguntar à autoridade", async () => {
  const f = setup();
  await expect(
    bootstrapAuthorizedJourneyFixture(
      { ...f.options, saved_view_limits: undefined } as never,
      f.source,
      f.io,
    ),
  ).rejects.toMatchObject({ code: "invalid_options" });
  expect(f.source.authorize).not.toHaveBeenCalled();
});
it.each(["kind", "fixture", "slug", "packet"])(
  "nega escopo aprovado divergente: %s",
  async (poison) => {
    const f = setup();
    const target = f.approval.environment.approved_target;
    if (target.kind !== "shared_local_fixture_tenant") throw new Error("test");
    if (poison === "kind") f.options.requested_target_kind = "exclusive_pg_harness";
    if (poison === "fixture") target.fixture_id = "20000000-0000-4000-8000-000000000002";
    if (poison === "slug") target.organization_slug = "other";
    if (poison === "packet") target.approved_packet_sha256 = "a".repeat(64);
    await expect(
      bootstrapAuthorizedJourneyFixture(f.options, f.source, f.io),
    ).rejects.toMatchObject({
      code: poison === "packet" ? "packet_scope_mismatch" : "environment_forbidden",
    });
    expect(f.order).toEqual(["authorize"]);
  },
);
it.each(["absent", "different-environment", "different-migration", "missing-0254"])(
  "exige readback confiável de schema: %s",
  async (poison) => {
    const f = setup();
    if (poison === "absent") delete f.approval.schema_readback;
    else if (poison === "different-environment")
      f.approval.schema_readback!.environment_id = "other";
    else if (poison === "missing-0254")
      delete f.approval.schema_readback!.migration_sha256["supabase/migrations/20261003040000_0254_agrelli_saved_view_changes.sql"];
    else
      f.approval.schema_readback!.migration_sha256[JOURNEY_BOOTSTRAP_SOURCES[0]] = "a".repeat(64);
    await expect(
      bootstrapAuthorizedJourneyFixture(f.options, f.source, f.io),
    ).rejects.toMatchObject({ code: "schema_delta_required" });
    expect(f.order).toEqual(["authorize"]);
  },
);
it.each([
  JOURNEY_PACKET_PATH,
  JOURNEY_BOOTSTRAP_SOURCES[0],
  "supabase/migrations/20261003040000_0254_agrelli_saved_view_changes.sql",
  "scripts/agrelli-journey-browser-fixture.ts",
  "scripts/agrelli-journey-operational-adapter.ts",
])("hash divergente %s impede ambiente/cliente", async (path) => {
  const f = setup();
  vi.mocked(f.io.readSource).mockImplementation(async (p) =>
    p === path ? "tampered" : syntheticSource(p),
  );
  await expect(bootstrapAuthorizedJourneyFixture(f.options, f.source, f.io)).rejects.toMatchObject({
    code: "source_hash_mismatch",
  });
  expect(f.io.readEnvironment).not.toHaveBeenCalled();
  expect(f.io.connect).not.toHaveBeenCalled();
});
it("manifesto parcial ou com paths arbitrários não lê o arquivo arbitrário", async () => {
  const f = setup();
  f.approval.source_sha256[".env"] = "a".repeat(64);
  await expect(bootstrapAuthorizedJourneyFixture(f.options, f.source, f.io)).rejects.toMatchObject({
    code: "source_manifest_mismatch",
  });
  expect(f.io.readSource).not.toHaveBeenCalled();
});
it("snapshot profundo resiste a mutação das opções/request/seams durante autorização", async () => {
  const f = setup();
  const runner = f.io.runner;
  vi.mocked(f.source.authorize).mockImplementation(async (request) => {
    expect(Object.isFrozen(request)).toBe(true);
    expect(Object.isFrozen(request.options.parameters)).toBe(true);
    expect(Object.isFrozen(request.options.saved_view_limits)).toBe(true);
    expect(Object.isFrozen(request.source_paths)).toBe(true);
    expect(() => {
      request.options.parameters.window_ms = 120000 as never;
    }).toThrow();
    f.options.parameters.window_ms = 120000 as never;
    f.options.saved_view_limits.max_views = 99 as never;
    f.options.fixtureId = "20000000-0000-4000-8000-000000000002";
    f.io.connect = vi.fn(async () => {
      throw new Error("replacement forbidden");
    });
    return f.approval;
  });
  await bootstrapAuthorizedJourneyFixture(f.options, f.source, f.io);
  expect(runner).toHaveBeenCalledWith(
    expect.objectContaining({
      fixtureId: "10000000-0000-4000-8000-000000000001",
      parameters: { window_ms: 60000, run_ttl_ms: 3600000, cursor_ttl_ms: 60000 },
      saved_view_limits: expect.objectContaining({ max_views: 4 }),
    }),
    expect.anything(),
  );
  expect(f.io.connect).not.toHaveBeenCalled();
});
it("snapshot da aprovação impede adulteração pós-await das referências devolvidas", async () => {
  const f = setup();
  vi.mocked(f.io.readSource).mockImplementation(async (p) => {
    f.approval.environment.database.port = 99;
    f.approval.fixture_password = "mutated-secret";
    f.approval.source_sha256[p] = "a".repeat(64);
    return syntheticSource(p);
  });
  await bootstrapAuthorizedJourneyFixture(f.options, f.source, f.io);
  expect(f.io.runner).toHaveBeenCalledWith(
    expect.objectContaining({ password: "unit-only-private-password" }),
    expect.anything(),
  );
});
it("shared usa conexões independentes, preflight completo e factory canônica somente depois dos gates", async () => {
  const f = setup();
  const result = await bootstrapAuthorizedJourneyFixture(f.options, f.source, f.io);
  expect(result.mode).toBe("applied");
  expect(f.io.connect).toHaveBeenCalledTimes(2);
  expect(f.order.indexOf("environment")).toBeGreaterThan(f.order.lastIndexOf("authorize"));
  expect(f.order.indexOf("admin")).toBeGreaterThan(f.order.lastIndexOf("source"));
  expect(f.owner.query).toHaveBeenCalledWith(
    expect.stringContaining("has_table_privilege"),
    expect.anything(),
  );
  expect(f.runtime.query).toHaveBeenCalledWith("set local role agrelli_worker");
  expect(f.owner.close).toHaveBeenCalledTimes(1);
  expect(f.runtime.close).toHaveBeenCalledTimes(1);
  expect(JSON.stringify(result)).not.toMatch(/password|service-key|postgresql/);
});
it("harness exige Auth stub explícito e nunca instancia cliente GoTrue vivo", async () => {
  const f = setup();
  f.options.requested_target_kind = "exclusive_pg_harness";
  f.approval.environment.approved_target = {
    kind: "exclusive_pg_harness",
    harness_id: "unit-harness",
    evidence_id: "unit-evidence",
    channels: "auth_stub_rest_sql_no_live_app",
  };
  await expect(bootstrapAuthorizedJourneyFixture(f.options, f.source, f.io)).rejects.toMatchObject({
    code: "harness_adapter_required",
  });
  expect(f.io.readEnvironment).not.toHaveBeenCalled();
  f.io.createHarnessAdmin = vi.fn(async () => ({}) as never);
  await bootstrapAuthorizedJourneyFixture(f.options, f.source, f.io);
  expect(f.io.createHarnessAdmin).toHaveBeenCalledTimes(1);
  expect(f.io.createAdmin).not.toHaveBeenCalled();
});
it.each([
  "SUPABASE_DB_URL",
  "SUPABASE_DB_ADMIN_URL",
  "SUPABASE_SERVICE_ROLE_KEY",
  "NEXT_PUBLIC_SUPABASE_URL",
] as const)("sem %s recusa sem fallback/conexão", async (key) => {
  const f = setup();
  delete (f.env as Partial<typeof f.env>)[key];
  await expect(bootstrapAuthorizedJourneyFixture(f.options, f.source, f.io)).rejects.toMatchObject({
    code: "configuration_unavailable",
  });
  expect(f.io.connect).not.toHaveBeenCalled();
});
it.each(["?host=elsewhere", "/other"])(
  "destino de URL inesperado é recusado: %s",
  async (suffix) => {
    const f = setup();
    f.env.SUPABASE_DB_URL += suffix;
    await expect(
      bootstrapAuthorizedJourneyFixture(f.options, f.source, f.io),
    ).rejects.toMatchObject({ code: "environment_forbidden" });
    expect(f.io.connect).not.toHaveBeenCalled();
  },
);
it.each(["runtime", "owner"] as const)(
  "SET ROLE ausente em %s recusa e fecha conexões",
  async (kind) => {
    const f = setup();
    const original = f[kind].query.getMockImplementation()!;
    f[kind].query.mockImplementation(async (sql) => {
      if (sql === "set local role agrelli_worker") throw new Error("private-password");
      return original(sql);
    });
    await expect(
      bootstrapAuthorizedJourneyFixture(f.options, f.source, f.io),
    ).rejects.toMatchObject({ code: `${kind}_role_required` });
    expect(f.runtime.close).toHaveBeenCalledTimes(1);
    expect(f[kind].query).toHaveBeenCalledWith("rollback");
    if (kind === "runtime") expect(f.io.connect).toHaveBeenCalledTimes(1);
    else expect(f.owner.close).toHaveBeenCalledTimes(1);
    expect(f.io.runner).not.toHaveBeenCalled();
  },
);
it.each(["schema", "privilege", "identity", "coordinates"])(
  "preflight owner recusa %s sem fixture",
  async (poison) => {
    const f = setup();
    const original = f.owner.query.getMockImplementation()!;
    if (poison === "coordinates") f.owner.connectionParameters.port = 9;
    f.owner.query.mockImplementation(async (sql) => {
      if (poison === "schema" && sql.includes("as present"))
        return { rows: [{ present: false }] } as never;
      if (poison === "privilege" && sql.includes("has_table_privilege"))
        return { rows: [{ allowed: false }] } as never;
      if (poison === "identity" && sql.includes("session_user")) return { rows: [] };
      return original(sql);
    });
    await expect(
      bootstrapAuthorizedJourneyFixture(f.options, f.source, f.io),
    ).rejects.toMatchObject({
      code: {
        schema: "schema_delta_required",
        privilege: "owner_privilege_required",
        identity: "owner_identity_forbidden",
        coordinates: "environment_forbidden",
      }[poison],
    });
    expect(f.io.runner).not.toHaveBeenCalled();
    expect(f.runtime.close).toHaveBeenCalledTimes(1);
    expect(f.owner.close).toHaveBeenCalledTimes(1);
  },
);
it("falha ao adquirir owner fecha runtime, sanitiza erro e não tenta repetir", async () => {
  const f = setup();
  vi.mocked(f.io.connect)
    .mockResolvedValueOnce(f.runtime)
    .mockRejectedValueOnce(new Error(f.env.SUPABASE_DB_ADMIN_URL));
  await expect(bootstrapAuthorizedJourneyFixture(f.options, f.source, f.io)).rejects.toMatchObject({
    message: "bootstrap_unavailable",
  });
  expect(f.io.connect).toHaveBeenCalledTimes(2);
  expect(f.runtime.close).toHaveBeenCalledTimes(1);
});
it("fonte alterada durante preflight recusa antes de Auth/fixture e fecha ambas conexões", async () => {
  const f = setup();
  let reads = 0;
  vi.mocked(f.io.readSource).mockImplementation(async (p) =>
    ++reads > JOURNEY_BOOTSTRAP_SOURCES.length + 1 ? "changed" : syntheticSource(p),
  );
  await expect(bootstrapAuthorizedJourneyFixture(f.options, f.source, f.io)).rejects.toMatchObject({
    code: "source_hash_mismatch",
  });
  expect(f.io.createAdmin).not.toHaveBeenCalled();
  expect(f.io.runner).not.toHaveBeenCalled();
  expect(f.owner.close).toHaveBeenCalledTimes(1);
  expect(f.runtime.close).toHaveBeenCalledTimes(1);
});
it("recibo parcial de falha de readback sobrevive a cleanup com falha; nenhum retry ou log", async () => {
  const f = setup();
  const log = vi.spyOn(console, "error").mockImplementation(() => undefined);
  const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
  const partial = {
    ...f.receipt,
    mode: "partial" as const,
    completed: ["organization"],
    attempted: ["organization", "verify"],
  };
  vi.mocked(f.io.runner).mockRejectedValue(new JourneyFixtureFailure(partial, "verify"));
  f.owner.close.mockRejectedValue(new Error(f.env.SUPABASE_DB_ADMIN_URL));
  try {
    await expect(
      bootstrapAuthorizedJourneyFixture(f.options, f.source, f.io),
    ).rejects.toMatchObject({ code: "fixture_partial", receipt: partial, cleanup_failed: true });
    expect(f.io.runner).toHaveBeenCalledTimes(1);
    expect(f.runtime.close).toHaveBeenCalledTimes(1);
    expect(log).not.toHaveBeenCalled();
    expect(warn).not.toHaveBeenCalled();
  } finally {
    log.mockRestore();
    warn.mockRestore();
  }
});
it("cleanup falho nunca devolve applied e preserva o recibo", async () => {
  const f = setup();
  f.runtime.close.mockRejectedValue(new Error("private-connection"));
  await expect(bootstrapAuthorizedJourneyFixture(f.options, f.source, f.io)).rejects.toMatchObject({
    code: "cleanup_failed",
    cleanup_failed: true,
    receipt: { mode: "partial", fixture_id: f.options.fixtureId },
  });
  expect(f.owner.close).toHaveBeenCalledTimes(1);
});
it("recusa conexão reutilizada como owner e a fecha só uma vez", async () => {
  const f = setup();
  vi.mocked(f.io.connect).mockResolvedValue(f.runtime as JourneyBootstrapConnection);
  await expect(bootstrapAuthorizedJourneyFixture(f.options, f.source, f.io)).rejects.toMatchObject({
    code: "independent_connections_required",
  });
  expect(f.runtime.close).toHaveBeenCalledTimes(1);
  expect(f.io.runner).not.toHaveBeenCalled();
});

it.each([false, true])(
  "factory pg dedicada fecha aquisição parcial e sanitiza erro (close fail=%s)",
  async (closeFails) => {
    const f = setup();
    const end = vi.fn(async () => {
      if (closeFails) throw new Error("private-owner-password");
    });
    const on = vi.fn();
    pgMock.make.mockReturnValue({
      on,
      connect: vi.fn(async () => {
        throw new Error(f.env.SUPABASE_DB_URL);
      }),
      end,
    });
    const overrides: Partial<JourneyBootstrapIO> = { ...f.io };
    delete overrides.connect;
    await expect(
      bootstrapAuthorizedJourneyFixture(f.options, f.source, overrides),
    ).rejects.toMatchObject({
      code: closeFails ? "connection_cleanup_failed" : "connection_unavailable",
      cleanup_failed: closeFails,
    });
    expect(end).toHaveBeenCalledTimes(1);
    expect(on).toHaveBeenCalledWith("error", expect.any(Function));
    expect(f.io.runner).not.toHaveBeenCalled();
  },
);
it("falha assíncrona pg é absorvida sem log e impede queries posteriores", async () => {
  const f = setup();
  let onError: (() => void) | undefined;
  const end = vi.fn(async () => undefined);
  pgMock.make.mockReturnValue({
    connectionParameters: {
      host: "127.0.0.1",
      port: 4,
      database: "synthetic",
      password: "private-owner-password",
    },
    on: vi.fn((_event: string, callback: () => void) => {
      onError = callback;
    }),
    connect: vi.fn(async () => {
      onError!();
    }),
    end,
    query: vi.fn(async () => {
      throw new Error("query after connection error forbidden");
    }),
  });
  const overrides: Partial<JourneyBootstrapIO> = { ...f.io };
  delete overrides.connect;
  await expect(
    bootstrapAuthorizedJourneyFixture(f.options, f.source, overrides),
  ).rejects.toMatchObject({ code: "connection_unavailable" });
  expect(end).toHaveBeenCalledTimes(1);
  expect(f.io.runner).not.toHaveBeenCalled();
});

it("preflight não exige grant worker para helper privado nem lê auth.users como worker", async () => {
  const f = setup();
  await bootstrapAuthorizedJourneyFixture(f.options, f.source, f.io);
  const calls = vi.mocked(f.runtime.query).mock.calls as unknown as [string, unknown[]?][];
  const check = calls.find(([sql]) => sql.includes("has_function_privilege"));
  expect(check?.[1]?.[0]).not.toContain(
    "agrelli_journey.validate_run_record_v1(uuid,uuid,uuid,text,jsonb)",
  );
  const present = calls.find(([sql]) => sql.includes("as present"));
  expect(present?.[0]).toContain("pg_catalog.pg_class");
  expect(present?.[0]).not.toContain("to_regclass");
  expect(f.order.indexOf("runtime:set local role agrelli_worker")).toBeLessThan(
    f.order.indexOf(`runtime:${present?.[0]}`),
  );
});
