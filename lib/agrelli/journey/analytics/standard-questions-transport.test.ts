import type { JourneyStorageDependencies } from "./run-store";
import { expect, it, vi } from "vitest";
import { dispatchJourneyRead } from "./standard-questions-transport";
import {
  standardQuestionPreviewResponseSchema,
  standardQuestionsCatalogSchema,
} from "./standard-questions-transport-contract";
import { STANDARD_QUESTIONS_VERSION } from "./standard-questions-contract";
import { createGoldenFixture } from "./golden-fixture";
import { JOURNEY_RETAINED_VERSIONS } from "./configuration-contract";
const org = "10000000-0000-4000-8000-000000000001";
function setup() {
  const result = createGoldenFixture().result;
  Object.assign(result.run.versions, JOURNEY_RETAINED_VERSIONS);
  const dependencies = {
    authorize: vi.fn(async () => ({ organization_id: org })),
    connect: vi.fn(),
  };
  const dispatch = vi.fn(async () => ({ ok: true as const, value: result }));
  const request = {
    catalog_version: STANDARD_QUESTIONS_VERSION,
    question_id: "pages_to_form",
    question_version: 1,
    query: result.run.query,
  };
  return { result, dependencies, dispatch, request };
}
it("reautoriza catálogo sem dispatch/DB e não aceita autoridade extra", async () => {
  const { dependencies, dispatch } = setup();
  const response = await dispatchJourneyRead(
    { operation: "standard_questions" },
    dependencies,
    dispatch,
  );
  expect(response.ok && standardQuestionsCatalogSchema.safeParse(response.value).success).toBe(
    true,
  );
  expect(dependencies.authorize).toHaveBeenCalledTimes(1);
  expect(dispatch).not.toHaveBeenCalled();
  expect(dependencies.connect).not.toHaveBeenCalled();
  expect(
    await dispatchJourneyRead(
      { operation: "standard_questions", state: "deterministic" },
      dependencies,
      dispatch,
    ),
  ).toEqual({ ok: false, code: "invalid_query" });
  expect(
    await dispatchJourneyRead(
      { operation: "standard_questions" },
      { ...dependencies, authorize: async () => null },
      dispatch,
    ),
  ).toEqual({ ok: false, code: "forbidden" });
});
it("preview compõe T06 preservando DTO e contrato browser-safe", async () => {
  const { request, dependencies, dispatch, result } = setup();
  const response = await dispatchJourneyRead(
    { operation: "preview_standard_question", request },
    dependencies,
    dispatch,
  );
  expect(response.ok).toBe(true);
  if (!response.ok) return;
  const preview = standardQuestionPreviewResponseSchema.parse(response.value);
  expect(preview.result).toEqual(result);
  expect((response.value as { result: unknown }).result).toBe(result);
  expect(dispatch).toHaveBeenCalledWith(
    { operation: "execute", query: request.query },
    expect.any(Object),
  );
  expect(
    standardQuestionPreviewResponseSchema.safeParse({ ...preview, state: "deterministic" }).success,
  ).toBe(false);
  expect(
    standardQuestionPreviewResponseSchema.safeParse({
      ...preview,
      presentation: {
        ...preview.presentation,
        volume: { metric: "matured_reached", page_order: [] },
      },
    }).success,
  ).toBe(false);
});
it("indisponibilidade tem motivo e autenticação, sem chamar T06", async () => {
  const { request, dependencies, dispatch } = setup();
  const input = {
    operation: "preview_standard_question",
    request: { ...request, question_id: "campaigns_to_form" },
  };
  expect(await dispatchJourneyRead(input, dependencies, dispatch)).toEqual({
    ok: false,
    code: "unavailable",
    reason: "resolved_campaign_catalog_and_campaign_grouping_unavailable",
  });
  expect(dispatch).not.toHaveBeenCalled();
  expect(
    await dispatchJourneyRead(input, { ...dependencies, authorize: async () => null }, dispatch),
  ).toEqual({ ok: false, code: "forbidden" });
});
it("recusa troca de tenant e propaga falha de autenticação sem retorno vazio", async () => {
  const { request, dependencies, dispatch } = setup();
  dependencies.authorize
    .mockResolvedValueOnce({ organization_id: org })
    .mockResolvedValue({ organization_id: "10000000-0000-4000-8000-000000000099" });
  expect(
    await dispatchJourneyRead(
      { operation: "preview_standard_question", request },
      dependencies,
      dispatch,
    ),
  ).toEqual({ ok: false, code: "forbidden" });
  expect(dispatch).not.toHaveBeenCalled();
  expect(
    await dispatchJourneyRead(
      { operation: "standard_questions" },
      {
        ...dependencies,
        authorize: async () => {
          throw new Error("private");
        },
      },
      dispatch,
    ),
  ).toEqual({ ok: false, code: "unavailable" });
});
it("mantém operação T06 na mesma dependência sem ampliar schema", async () => {
  const { dependencies, dispatch } = setup();
  const op = { operation: "read_run", run_id: org };
  await dispatchJourneyRead(op, dependencies, dispatch);
  expect(dispatch).toHaveBeenCalledWith(op, dependencies);
  expect(await dispatchJourneyRead({ ...op, grant: true }, dependencies, dispatch)).toEqual({
    ok: false,
    code: "invalid_query",
  });
});
it("HTTP composition preserves signals through both preview relays and execute", async () => {
  const f = setup(),
    controller = new AbortController();
  const deps = { ...f.dependencies, signal: controller.signal };
  let observed: AbortSignal | undefined;
  const dispatch = vi.fn(async (_input: unknown, bound: JourneyStorageDependencies) => {
    observed = bound.signal;
    return { ok: true as const, value: f.result };
  });
  expect(
    (
      await dispatchJourneyRead(
        { operation: "preview_standard_question", request: f.request },
        deps,
        dispatch,
      )
    ).ok,
  ).toBe(true);
  expect(observed).toBe(controller.signal);
  await dispatchJourneyRead({ operation: "execute", query: f.request.query }, deps, dispatch);
  expect(dispatch).toHaveBeenLastCalledWith({ operation: "execute", query: f.request.query }, deps);
  expect((await dispatchJourneyRead({ operation: "standard_questions" }, deps, dispatch)).ok).toBe(
    true,
  );
});
it("pre-aborted HTTP preview/catalog/execute never dispatch or query", async () => {
  const f = setup(),
    controller = new AbortController();
  controller.abort();
  for (const input of [
    { operation: "preview_standard_question", request: f.request },
    { operation: "standard_questions" },
    { operation: "execute", query: f.request.query },
  ])
    expect(
      await dispatchJourneyRead(
        input,
        { ...f.dependencies, signal: controller.signal },
        f.dispatch,
      ),
    ).toEqual({ ok: false, code: "unavailable" });
  expect(f.dependencies.authorize).not.toHaveBeenCalled();
  expect(f.dependencies.connect).not.toHaveBeenCalled();
  expect(f.dispatch).not.toHaveBeenCalled();
});
it("abort during initial guard settles before late authorization and prevents downstream work", async () => {
  for (const fail of [false, true]) {
    const f = setup(),
      controller = new AbortController();
    let resolve!: (value: { organization_id: string }) => void, reject!: (error: Error) => void;
    f.dependencies.authorize.mockImplementation(
      () =>
        new Promise((a, b) => {
          resolve = a;
          reject = b;
        }),
    );
    const pending = dispatchJourneyRead(
      { operation: "preview_standard_question", request: f.request },
      { ...f.dependencies, signal: controller.signal },
      f.dispatch,
    );
    await Promise.resolve();
    controller.abort();
    expect(await pending).toEqual({ ok: false, code: "unavailable" });
    if (fail) reject(new Error("late private failure"));
    else resolve({ organization_id: org });
    await Promise.resolve();
    await Promise.resolve();
    expect(f.dispatch).not.toHaveBeenCalled();
    expect(f.dependencies.connect).not.toHaveBeenCalled();
  }
});
