// @vitest-environment node
import { describe, expect, it } from "vitest";
import { createGoldenFixture } from "../analytics/golden-fixture";
import { JOURNEY_RETAINED_VERSIONS } from "../analytics/configuration-contract";
import { ANALYTICS_INVESTIGATOR_CATALOG } from "../analytics/investigator-contract";
import { analyticsPageKey } from "../analytics/contract";
import { createSavedViewSchema, savedViewSchema, SAVED_VIEW_CONTRACT_VERSION } from "./contract";
import { savedViewQueryDigest, validateSavedViewCandidate } from "./validation";

function fixture() {
  const run = structuredClone(createGoldenFixture().result.run);
  run.versions = { ...JOURNEY_RETAINED_VERSIONS, retention: "fixture.v1" };
  const definition = {
    contract_version: SAVED_VIEW_CONTRACT_VERSION,
    kind: "saved_view" as const,
    name: "Visão sintética",
    query: run.query,
  };
  const current = {
    id: "30000000-0000-4000-8000-000000000001",
    organization_id: run.organization_id,
    owner_user_id: "30000000-0000-4000-8000-000000000002",
    revision: 2,
    definition,
  };
  const scope = {
    organization_id: run.organization_id,
    owner_user_id: current.owner_user_id,
    context_run_id: run.run_id,
    turn_id: "30000000-0000-4000-8000-000000000003",
  };
  const configuration = {
    organization_id: run.organization_id,
    connection_id: run.query.connection_id,
    funnel_version_id: run.query.funnel_version_id,
    configuration_version: "fixture.v1",
    analytic_origin: run.inputs.anchor_replay.partition_origin,
    policy: run.query.policy,
    entry_pages: run.query.entry_pages,
    target_pages: run.query.target_pages,
    known_history_gaps: [],
    retention: { version: "fixture.v1", run_ttl_ms: 10000, cursor_ttl_ms: 1000 },
    versions: run.versions,
    labels: [...run.query.entry_pages, ...run.query.target_pages].map((page) => ({
      page: analyticsPageKey(page),
      label: "Sintético",
    })),
    investigator_catalog: ANALYTICS_INVESTIGATOR_CATALOG,
  };
  const candidate = {
    operation: "update" as const,
    object_id: current.id,
    base_revision: 2,
    definition,
    preview: {
      run_id: run.run_id,
      result_digest: run.result_digest,
      query_digest: savedViewQueryDigest(run.query),
      configuration_version: "fixture.v1",
      context_run_id: scope.context_run_id,
      turn_id: scope.turn_id,
    },
  };
  const deps = {
    scope,
    current,
    configuration,
    previewRun: run,
    now: run.created_at,
    executorVersion: "fixture.v1",
    compatibilityManifest: {
      manifest_version: "fixture.v1",
      executor: "journey_assistant",
      executor_version: "fixture.v1",
      contract_version: SAVED_VIEW_CONTRACT_VERSION,
      configuration_version: "fixture.v1",
      operations: ["update", "revert"],
    },
  };
  return { candidate, deps };
}

describe("visão pessoal: contrato puro, sem autoridade", () => {
  it("aceita definição absoluta e candidato, nunca autorização de aplicação", () => {
    const { candidate, deps } = fixture();
    expect(createSavedViewSchema.parse({ definition: candidate.definition })).toEqual({
      definition: candidate.definition,
    });
    expect(validateSavedViewCandidate(candidate, deps)).toMatchObject({
      ok: true,
      state: "validated_candidate",
      authorization: "not_evaluated",
    });
  });
  it("rejeita ID/owner/grant na criação e authority/código/classes futuras no candidato", () => {
    const { candidate, deps } = fixture();
    for (const key of ["id", "owner_user_id", "grant"])
      expect(
        createSavedViewSchema.safeParse({ definition: candidate.definition, [key]: "arbitrário" })
          .success,
      ).toBe(false);
    for (const key of ["issuer", "executor", "capability", "grant", "sql", "jsx"])
      expect(validateSavedViewCandidate({ ...candidate, [key]: "arbitrário" }, deps)).toEqual({
        ok: false,
        code: "invalid_candidate",
      });
    expect(
      validateSavedViewCandidate(
        { ...candidate, definition: { ...candidate.definition, kind: "canvas_template" } },
        deps,
      ).ok,
    ).toBe(false);
  });
  it("rejeita campo, operador, grão ou período relativo fora da DSL T01", () => {
    const { candidate, deps } = fixture();
    for (const query of [
      { ...candidate.definition.query, cohort: { relative: "last_7_days" } },
      { ...candidate.definition.query, grain: "person" },
      {
        ...candidate.definition.query,
        filters: [
          {
            scope: "entry",
            correlation: "same_arrival_snapshot",
            predicates: [{ field: "person.email", operator: "eq", value: "synthetic" }],
          },
        ],
      },
      { ...candidate.definition.query, sql: "select 1" },
    ])
      expect(
        validateSavedViewCandidate(
          { ...candidate, definition: { ...candidate.definition, query } },
          deps,
        ),
      ).toEqual({ ok: false, code: "invalid_candidate" });
  });
  it("não inventa registry/manifesto e rejeita executor/configuração incompatíveis", () => {
    const { candidate, deps } = fixture();
    for (const compatibilityManifest of [
      null,
      {},
      { ...deps.compatibilityManifest, executor: "commercial_agent" },
      { ...deps.compatibilityManifest, executor_version: "other.v1" },
      { ...deps.compatibilityManifest, configuration_version: "other.v1" },
      { ...deps.compatibilityManifest, operations: ["revert"] },
    ])
      expect(validateSavedViewCandidate(candidate, { ...deps, compatibilityManifest })).toEqual({
        ok: false,
        code: "incompatible_manifest",
      });
  });
  it("rejeita tenant/owner/objeto divergentes e CAS obsoleto ou inválido", () => {
    const { candidate, deps } = fixture();
    const other = "40000000-0000-4000-8000-000000000001";
    for (const key of ["organization_id", "owner_user_id", "id"])
      expect(
        validateSavedViewCandidate(candidate, {
          ...deps,
          current: { ...deps.current, [key]: other },
        }),
      ).toEqual({ ok: false, code: "scope_mismatch" });
    expect(validateSavedViewCandidate({ ...candidate, base_revision: 1 }, deps)).toEqual({
      ok: false,
      code: "version_conflict",
    });
    for (const base_revision of [0, -1, 1.5, Number.MAX_SAFE_INTEGER + 1])
      expect(validateSavedViewCandidate({ ...candidate, base_revision }, deps)).toEqual({
        ok: false,
        code: "invalid_candidate",
      });
  });
  it("vincula prévia a query, resultado, turno e contexto sem autenticar hashes", () => {
    const { candidate, deps } = fixture();
    for (const key of ["run_id", "turn_id", "context_run_id", "result_digest", "query_digest"]) {
      const value = key.endsWith("digest")
        ? "f".repeat(64)
        : "40000000-0000-4000-8000-000000000001";
      expect(
        validateSavedViewCandidate(
          { ...candidate, preview: { ...candidate.preview, [key]: value } },
          deps,
        ),
      ).toEqual({ ok: false, code: "preview_mismatch" });
    }
    const query = { ...candidate.definition.query, as_of: candidate.definition.query.cohort.from };
    expect(
      validateSavedViewCandidate(
        {
          ...candidate,
          definition: { ...candidate.definition, query },
          preview: { ...candidate.preview, query_digest: savedViewQueryDigest(query) },
        },
        deps,
      ),
    ).toEqual({ ok: false, code: "preview_mismatch" });
  });
  it("exige prévia corrente na igualdade do TTL, mas abertura da definição independe do TTL", () => {
    const { candidate, deps } = fixture();
    expect(
      validateSavedViewCandidate(candidate, { ...deps, now: deps.previewRun.expires_at }),
    ).toEqual({ ok: false, code: "preview_expired" });
    expect(savedViewSchema.parse(deps.current).definition.query).toEqual(
      candidate.definition.query,
    );
    expect(validateSavedViewCandidate(candidate, { ...deps, previewRun: null })).toEqual({
      ok: false,
      code: "unavailable",
    });
  });
  it("revalida catálogo/política e versões do run", () => {
    const { candidate, deps } = fixture();
    expect(
      validateSavedViewCandidate(candidate, {
        ...deps,
        configuration: { ...deps.configuration, entry_pages: [] },
      }),
    ).toEqual({ ok: false, code: "invalid_configuration" });
    expect(
      validateSavedViewCandidate(candidate, {
        ...deps,
        previewRun: {
          ...deps.previewRun,
          versions: { ...deps.previewRun.versions, engine: "other.v1" },
        },
      }),
    ).toEqual({ ok: false, code: "incompatible_manifest" });
  });
  it("revert exige definição histórica confiável anterior do mesmo objeto/owner", () => {
    const { candidate, deps } = fixture();
    const revert = { ...candidate, operation: "revert", restore_revision: 1 };
    expect(validateSavedViewCandidate(revert, deps)).toEqual({
      ok: false,
      code: "restore_mismatch",
    });
    const restoreVersion = { ...deps.current, revision: 1 };
    expect(validateSavedViewCandidate(revert, { ...deps, restoreVersion }).ok).toBe(true);
    expect(
      validateSavedViewCandidate(revert, {
        ...deps,
        restoreVersion: {
          ...restoreVersion,
          definition: { ...restoreVersion.definition, name: "Outra" },
        },
      }),
    ).toEqual({ ok: false, code: "restore_mismatch" });
    expect(
      validateSavedViewCandidate(
        { ...revert, restore_revision: 2 },
        { ...deps, restoreVersion: deps.current },
      ),
    ).toEqual({ ok: false, code: "restore_mismatch" });
  });
  it("não altera definição/query/dependências e normaliza precisão temporal no digest", () => {
    const { candidate, deps } = fixture();
    const before = JSON.stringify({ candidate, deps });
    validateSavedViewCandidate(candidate, deps);
    expect(JSON.stringify({ candidate, deps })).toBe(before);
    expect(
      savedViewQueryDigest({
        ...candidate.definition.query,
        as_of: candidate.definition.query.as_of.replace(".000Z", ".000000Z"),
      }),
    ).toBe(savedViewQueryDigest(candidate.definition.query));
  });
});
