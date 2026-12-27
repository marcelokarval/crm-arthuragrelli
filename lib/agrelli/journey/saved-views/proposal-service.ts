import { analyticsResultSchema, analyticsTimestampSchema } from "../analytics/contract";
import { validateJourneyConfiguration } from "../analytics/configuration";
import { awaitAnalyticsOperation } from "../analytics/operation-wait";
import { previewStandardQuestion, type StandardQuestionDependencies } from "../analytics/standard-questions";
import { STANDARD_QUESTIONS_VERSION } from "../analytics/standard-questions-contract";
import { parseUtcMicroseconds } from "../analytics/time";
import type { SavedViewInvocation } from "./authority";
import { savedViewSchema } from "./contract";
import { journeyAssistantRegistry, validateJourneyAssistantCompatibility } from "./registry";
import { savedViewQueryDigest } from "./validation";
import { savedViewProposalInputSchema, savedViewProposalSchema, type SavedViewProposal } from "./proposal-contract";

/** Trusted composition-root dependencies; never deserialize these from model input.
 * readVersion must read an immutable owned revision, not the current-view RPC. */
export interface SavedViewProposalDependencies {
  authority: { revalidate(invocation: unknown): Promise<SavedViewInvocation> };
  readView(invocation: SavedViewInvocation, objectId: string, signal: AbortSignal): Promise<unknown>;
  readVersion(invocation: SavedViewInvocation, objectId: string, revision: number, signal: AbortSignal): Promise<unknown>;
  readConfiguration(invocation: SavedViewInvocation, funnelId: string, signal: AbortSignal): Promise<unknown>;
  analytics: StandardQuestionDependencies;
  signal: AbortSignal;
  now(): string;
}
const stable = (value: unknown) => JSON.stringify(value, (_key, item) =>
  item && typeof item === "object" && !Array.isArray(item)
    ? Object.fromEntries(Object.entries(item).sort(([a], [b]) => a.localeCompare(b))) : item);
const codes = ["invalid_candidate", "forbidden", "unavailable", "scope_mismatch", "version_conflict", "restore_mismatch", "preview_mismatch", "preview_expired", "invalid_configuration", "incompatible_versions", "run_expired"] as const;
type Code = typeof codes[number];
const fail = (code: Code): never => { throw new Error(code); };

/** Proposal only: no grant selection, write, quota, operation ID or promotion. */
export async function proposeSavedView(raw: unknown, invocation: unknown, deps: SavedViewProposalDependencies): Promise<{ ok: true; value: SavedViewProposal } | { ok: false; code: Code }> {
  const input = savedViewProposalInputSchema.safeParse(raw);
  if (!input.success) return { ok: false, code: "invalid_candidate" };
  try {
    const wait = <T>(fn: () => Promise<T>) => awaitAnalyticsOperation(deps.signal, fn);
    const initial = Object.freeze(structuredClone(await wait(() => deps.authority.revalidate(invocation))));
    // Snapshot bindings: a mutable injected source cannot silently switch actors/turns.
    const binding = stable(initial);
    const fresh = async () => {
      const current = await wait(() => deps.authority.revalidate(invocation));
      if (stable(current) !== binding) fail("forbidden");
      if (parseUtcMicroseconds(analyticsTimestampSchema.parse(deps.now())) >= parseUtcMicroseconds(initial.expires_at)) fail("forbidden");
      return current;
    };
    const checked = async <T>(fn: (identity: SavedViewInvocation) => Promise<T>) => {
      const identity = await fresh();
      const result = await wait(() => fn(identity));
      await fresh();
      return result;
    };
    const request = input.data;
    const owned = (rawView: unknown) => {
      const view = savedViewSchema.parse(rawView);
      if (view.id !== request.object_id || view.organization_id !== initial.organization_id || view.owner_user_id !== initial.actor_id) fail("scope_mismatch");
      return view;
    };
    const current = owned(await checked(i => deps.readView(i, request.object_id, deps.signal)));
    if (current.revision !== request.base_revision) fail("version_conflict");
    let definition;
    if (request.operation === "revert") {
      const historical = owned(await checked(i => deps.readVersion(i, request.object_id, request.restore_revision, deps.signal)));
      if (historical.revision !== request.restore_revision || historical.revision >= current.revision) fail("restore_mismatch");
      definition = historical.definition;
    } else definition = request.definition;
    const configurationRaw = await checked(i => deps.readConfiguration(i, definition.query.funnel_version_id, deps.signal));
    let configuration;
    try { configuration = validateJourneyConfiguration(configurationRaw, initial.organization_id, definition.query); }
    catch { return { ok: false, code: "invalid_configuration" }; }
    const analytics: StandardQuestionDependencies = {
      ...deps.analytics, signal: deps.signal,
      authorize: () => checked(async () => {
        const principal = await wait(() => deps.analytics.authorize());
        if (principal?.organization_id !== initial.organization_id) fail("forbidden");
        return principal;
      }),
    };
    const preview = await checked(() => previewStandardQuestion({
      catalog_version: STANDARD_QUESTIONS_VERSION, question_id: "pages_to_form", question_version: 1, query: definition.query,
    }, analytics));
    if (!preview.ok) return { ok: false, code: codes.includes(preview.code as Code) ? preview.code as Code : "preview_mismatch" };
    const result = analyticsResultSchema.parse(preview.result);
    const readback = await checked(() => analytics.dispatch({ operation: "read_run", run_id: result.run.run_id }, analytics));
    if (!readback.ok) return { ok: false, code: codes.includes(readback.code as Code) ? readback.code as Code : "preview_mismatch" };
    if (stable(analyticsResultSchema.parse(readback.value)) !== stable(result)) fail("preview_mismatch");
    const run = result.run;
    const registry = journeyAssistantRegistry();
    if (!validateJourneyAssistantCompatibility({ executor: initial.executor, executor_version: initial.executor_version, saved_view_contract: registry.saved_view_contract, analytics_contract: run.contract_version, versions: run.versions }).ok || stable(configuration.versions) !== stable(run.versions)) fail("incompatible_versions");
    if (run.organization_id !== initial.organization_id || savedViewQueryDigest(run.query) !== savedViewQueryDigest(definition.query)) fail("preview_mismatch");
    const latest = owned(await checked(i => deps.readView(i, request.object_id, deps.signal)));
    if (latest.revision !== current.revision || stable(latest.definition) !== stable(current.definition)) fail("version_conflict");
    await fresh();
    const now = parseUtcMicroseconds(analyticsTimestampSchema.parse(deps.now()));
    if (now < parseUtcMicroseconds(run.created_at) || now >= parseUtcMicroseconds(run.expires_at) || now >= parseUtcMicroseconds(run.inputs.facts_expires_at)) fail("preview_expired");
    return { ok: true, value: savedViewProposalSchema.parse({
      state: "validated_proposal", application: "unavailable", promotion: "unavailable", grant: "not_evaluated",
      candidate: { ...request, definition, preview: {
        run_id: run.run_id, result_digest: run.result_digest, query_digest: savedViewQueryDigest(definition.query),
        configuration_version: configuration.configuration_version, context_run_id: initial.context_run_id, turn_id: initial.turn_id,
      } },
    }) };
  } catch (error) {
    const code = error instanceof Error && codes.includes(error.message as Code) ? error.message as Code : "unavailable";
    return { ok: false, code };
  }
}
