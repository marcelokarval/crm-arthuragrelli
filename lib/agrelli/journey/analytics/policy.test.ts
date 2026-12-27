import { describe, expect, it, vi } from "vitest";
import type { AnalyticsQuery, AnalyticsRun } from "./contract";
import { authorizeAnalyticsRead, classifyEpisode, episodeBoundaryDecision, reachDecision, summarizeEpisodes } from "./policy";

const id = (n: number) => `00000000-0000-4000-8000-${n.toString().padStart(12, "0")}`;
const page = { site_id: id(1), page_id: id(2), page_version_id: id(3) };
const policy = {
  version: "episode.v1",
  window_ms: 3600000,
  interval: "half_open" as const,
  reentry: "first_eligible_anchor" as const,
  reach: "strictly_after_anchor" as const,
  time_basis: "provider_occurred_at" as const,
  identity_scope: "organization_connection_technical_identity_funnel" as const,
};

function queryFixture(): AnalyticsQuery {
  return {
    contract_version: "agrelli.journey.analytics.v1",
    connection_id: id(4),
    funnel_version_id: id(5),
    cohort: { from: "2026-10-01T00:00:00.000Z", to: "2026-10-02T00:00:00.000Z", timezone: "America/Bahia" },
    as_of: "2026-10-03T00:00:00.000Z",
    knowledge_mode: "as_known",
    policy,
    entry_pages: [page],
    target_pages: [{ ...page, page_id: id(6), page_version_id: id(7) }],
    attribution: "entry_client_declared",
    relation: "eventual_reach",
    filters: [],
  };
}

function countsFixture() {
  return {
    episodes_total: 10,
    matured_total: 8,
    matured_reached: 2,
    matured_without_observed_reach: 5,
    matured_indeterminate: 1,
    open_total: 2,
    open_reached: 1,
    open_without_observed_reach: 1,
    open_indeterminate: 0,
    matured_evaluable: 7,
    matured_rate: 2 / 7,
  };
}

function runFixture(): AnalyticsRun {
  return {
    contract_version: "agrelli.journey.analytics.v1",
    run_id: id(10),
    organization_id: id(11),
    query: queryFixture(),
    created_at: "2026-10-03T00:00:00.000Z",
    expires_at: "2026-10-04T00:00:00.000Z",
    data_through: "2026-10-02T23:00:00.000Z",
    result_digest: "a".repeat(64),
    versions: {
      engine: "analytics.v1", catalog: "fields.v1", page_catalog: "pages.v1",
      page_resolver: "resolver.v1", identity: "identity.v1", extractor: "fp360.v1",
      attribution: "client_declared.v1", retention: "test-retention.v1",
    },
    inputs: {
      fact_set_id: id(12), digest: "b".repeat(64),
      facts_expires_at: "2026-10-04T00:00:00.000Z",
      anchor_replay: { kind: "complete_prefix", partition_origin: "2026-01-01T00:00:00.000Z" },
    },
  };
}


const instant = (at: string, domain = "provider-connection-1") => ({ at, domain, basis: "provider_occurred_at" as const });
const anchor = instant("2026-10-01T00:00:00.000Z");


describe("decisões temporais puras, sem gerar fatos", () => {
  it("distingue 1us e preserva deadline exato com âncora fracionária", () => {
    const precise = instant("2026-10-01T00:00:00.123456Z");
    expect(reachDecision(precise, instant("2026-10-01T00:00:00.123457Z"), policy)).toBe("reached");
    expect(episodeBoundaryDecision(precise, instant("2026-10-01T00:00:00.123455Z"), policy)).toBe("before_anchor");
    expect(episodeBoundaryDecision(precise, precise, policy)).toBe("ambiguous_order");
    expect(reachDecision(precise, instant("2026-10-01T01:00:00.123455Z"), policy)).toBe("reached");
    expect(reachDecision(precise, instant("2026-10-01T01:00:00.123456Z"), policy)).toBe("outside_window");
    expect(classifyEpisode(precise, policy, "2026-10-01T01:00:00.123455Z", "reached").maturity).toBe("open");
    expect(classifyEpisode(precise, policy, "2026-10-01T01:00:00.123456Z", "reached").maturity).toBe("matured");
    expect(reachDecision(instant("1969-12-31T23:59:59.999999Z"), instant("1970-01-01T00:00:00.000000Z"), policy)).toBe("reached");
  });
  it("reentrada não desloca âncora e deadline pertence à próxima janela", () => {
    expect(episodeBoundaryDecision(anchor, instant("2026-10-01T00:59:59.999Z"), policy)).toBe("same_episode");
    expect(episodeBoundaryDecision(anchor, instant("2026-10-01T01:00:00.000Z"), policy)).toBe("new_episode");
    expect(episodeBoundaryDecision(anchor, anchor, policy)).toBe("ambiguous_order");
    expect(episodeBoundaryDecision(anchor, instant("2026-09-30T23:59:59.999Z"), policy)).toBe("before_anchor");
  });

  it("alcance exige ordem demonstrada; não inventa ordem por UUID ou recepção", () => {
    expect(reachDecision(anchor, instant("2026-10-01T00:00:00.001Z"), policy)).toBe("reached");
    expect(reachDecision(anchor, anchor, policy)).toBe("indeterminate");
    expect(reachDecision(anchor, instant("2026-10-01T01:00:00.000Z"), policy)).toBe("outside_window");
    expect(reachDecision(anchor, instant("2026-10-01T00:01:00.000Z", "other-clock"), policy)).toBe("indeterminate");
  });

  it("janela aberta pode ter alcance; prazo encerrado insuficiente fica indeterminado", () => {
    expect(classifyEpisode(anchor, policy, "2026-10-01T00:30:00.000Z", "reached")).toEqual({ maturity: "open", reach: "reached" });
    expect(classifyEpisode(anchor, policy, "2026-10-01T01:00:00.000Z", "indeterminate")).toEqual({ maturity: "matured", reach: "indeterminate" });
    expect(() => classifyEpisode(anchor, policy, "2026-09-30T23:00:00.000Z", "not_observed")).toThrow();
  });

  it("taxa maturada ignora alcance aberto e mantém indeterminados visíveis", () => {
    expect(summarizeEpisodes([
      ...Array.from({ length: 2 }, () => ({ maturity: "matured" as const, reach: "reached" as const })),
      ...Array.from({ length: 5 }, () => ({ maturity: "matured" as const, reach: "not_observed" as const })),
      { maturity: "matured", reach: "indeterminate" },
      { maturity: "open", reach: "reached" },
      { maturity: "open", reach: "not_observed" },
    ])).toEqual(countsFixture());
    expect(summarizeEpisodes([]).matured_rate).toBeNull();
    expect(summarizeEpisodes([{ maturity: "matured", reach: "indeterminate" }]).matured_rate).toBeNull();
  });
});

describe("leitura reautorizada e reprodução fail-closed", () => {
  function dependencies() {
    const run = runFixture();
    return {
      authorize: vi.fn(async () => ({ organization_id: run.organization_id })),
      loadRun: vi.fn(async () => run),
      verifyRetainedInputs: vi.fn(async () => true),
      now: () => "2026-10-03T12:00:00.000Z",
    };
  }

  it("exige guard agent a cada leitura, inclusive após revogação", async () => {
    const deps = dependencies();
    expect((await authorizeAnalyticsRead(runFixture().run_id, deps)).ok).toBe(true);
    expect(deps.authorize).toHaveBeenCalledWith("agent");
    deps.authorize.mockResolvedValueOnce(null as never);
    expect(await authorizeAnalyticsRead(runFixture().run_id, deps)).toEqual({ ok: false, code: "forbidden" });
    expect(deps.authorize).toHaveBeenCalledTimes(2);
    expect(deps.loadRun).toHaveBeenCalledTimes(1);
  });

  it("tenant inválido não revela run nem consulta fatos", async () => {
    const deps = dependencies();
    deps.authorize.mockResolvedValue({ organization_id: "00000000-0000-4000-8000-999999999999" });
    expect(await authorizeAnalyticsRead(runFixture().run_id, deps)).toEqual({ ok: false, code: "not_found" });
    expect(deps.verifyRetainedInputs).not.toHaveBeenCalled();
  });

  it("expira no instante exato e expurgo antecipado invalida replay", async () => {
    const deps = dependencies();
    deps.now = () => runFixture().expires_at;
    expect(await authorizeAnalyticsRead(runFixture().run_id, deps)).toEqual({ ok: false, code: "run_expired" });
    deps.now = () => "2026-10-03T12:00:00.000Z";
    deps.verifyRetainedInputs.mockResolvedValue(false);
    expect(await authorizeAnalyticsRead(runFixture().run_id, deps)).toEqual({ ok: false, code: "run_expired" });
  });

  it("retenção respeita o microssegundo anterior e a igualdade exata", async () => {
    const deps = dependencies();
    const run = runFixture();
    run.expires_at = "2026-10-04T00:00:00.000001Z";
    run.inputs.facts_expires_at = run.expires_at;
    deps.loadRun.mockResolvedValue(run);
    deps.now = () => "2026-10-04T00:00:00.000000Z";
    expect((await authorizeAnalyticsRead(run.run_id, deps)).ok).toBe(true);
    deps.now = () => run.expires_at;
    expect(await authorizeAnalyticsRead(run.run_id, deps)).toEqual({ ok: false, code: "run_expired" });
  });

  it("falha de storage/guard fecha leitura sem propagar mensagem sensível", async () => {
    const deps = dependencies();
    deps.verifyRetainedInputs.mockRejectedValue(new Error("segredo que não pode sair"));
    expect(await authorizeAnalyticsRead(runFixture().run_id, deps)).toEqual({ ok: false, code: "unavailable" });
  });
});
