/** Preparation library only: no CLI, env, clients, refresh, cleanup or automatic execution. */
import { randomBytes, randomUUID } from "node:crypto";
import { z } from "zod";
import {
  fingerprint360Reference,
  ingestFingerprint360,
  type Fingerprint360Keys,
  type Fingerprint360IngressInput,
} from "../lib/agrelli/fingerprint/360/ingest";
import { PostgresFingerprint360Repository } from "../lib/agrelli/fingerprint/360/postgres";
import { analyticsPageKey, type AnalyticsPage } from "../lib/agrelli/journey/analytics/contract";
import {
  journeyConfigurationSchema,
  JOURNEY_RETAINED_VERSIONS,
  type JourneyConfiguration,
} from "../lib/agrelli/journey/analytics/configuration-contract";
import { ANALYTICS_INVESTIGATOR_CATALOG } from "../lib/agrelli/journey/analytics/investigator-contract";
import type {
  BrowserFixtureQueryClient,
  BrowserFixtureAuthAdmin,
} from "./agrelli-fingerprint-360-browser-fixture";

const parametersSchema = z.strictObject({
  window_ms: z.literal(60_000),
  run_ttl_ms: z.literal(3_600_000),
  cursor_ttl_ms: z.literal(60_000),
});
/** Limites técnicos exclusivos da prova sintética T13; nunca defaults de negócio. */
export const journeyFixtureSavedViewLimitsSchema = z.strictObject({
  configuration_version: z.literal("journey.browser-fixture.saved-views.v1"),
  max_pending_reservations: z.literal(8),
  max_pending_operations: z.literal(8),
  max_views: z.literal(4),
});
export type JourneyFixtureSavedViewLimits = z.infer<typeof journeyFixtureSavedViewLimitsSchema>;
const uuidSchema = z.uuid().toLowerCase();
const locals = new Set(["localhost", "127.0.0.1", "::1"]);
export interface JourneyFixtureCatalog {
  organization_id: string;
  connection_id: string;
  site_id: string;
  binding_id: string;
  owner_key: "journey-browser-fixture";
  version: "journey.browser-fixture.v1";
  clock_domain: "journey.browser-fixture.clock.v1";
  pages: {
    page: AnalyticsPage;
    route_reference: string;
    identifier_key_version: string;
    valid_from: string;
  }[];
}
export const journeyFixtureTargetKindSchema = z.enum([
  "exclusive_pg_harness",
  "shared_local_fixture_tenant",
]);
export type JourneyFixtureTargetKind = z.infer<typeof journeyFixtureTargetKindSchema>;
const auditReference = z.string().trim().min(1);
/** Referências auditáveis: somente o callback confiável verifica evidência e autorização humana. */
const approvedTargetSchema = z.discriminatedUnion("kind", [
  z.strictObject({
    kind: z.literal("exclusive_pg_harness"),
    harness_id: auditReference,
    evidence_id: auditReference,
    channels: z.literal("auth_stub_rest_sql_no_live_app"),
  }),
  z.strictObject({
    kind: z.literal("shared_local_fixture_tenant"),
    human_approval_id: auditReference,
    approved_packet_sha256: z.string().regex(/^[a-f0-9]{64}$/),
    fixture_id: uuidSchema,
    organization_slug: auditReference,
    isolation_exception: z.literal("shared_app_auth_database"),
    retention: z.literal("complete_and_partial_fixture_state"),
  }),
]);
export type JourneyFixtureApprovedTarget = z.infer<typeof approvedTargetSchema>;
export const journeyFixtureEnvironmentSchema = z.strictObject({
  approved_target: approvedTargetSchema,
  environment_id: auditReference,
  app_origin: z.string().refine(localOrigin),
  auth_origin: z.string().refine(localOrigin),
  database: z.strictObject({
    host: z.enum(["localhost", "127.0.0.1", "::1"]),
    port: z.number().int().min(1).max(65535),
    name: z.string().min(1),
  }),
});
/** Retorno exclusivo do callback confiável; strings/loopback não provam isolamento ou autorização. */
export type JourneyFixtureEnvironment = z.infer<typeof journeyFixtureEnvironmentSchema>;
export function journeyFixtureTargetMatches(
  environment: JourneyFixtureEnvironment,
  requestedKind: JourneyFixtureTargetKind,
  fixtureId: string,
): boolean {
  const target = environment.approved_target;
  return (
    target.kind === requestedKind &&
    (target.kind === "exclusive_pg_harness" ||
      (target.fixture_id === fixtureId &&
        target.organization_slug === `journey-browser-${fixtureId}`))
  );
}
export interface JourneyFixtureDependencies {
  database: BrowserFixtureQueryClient & {
    connectionParameters: { host: string; port: number; database: string };
  };
  authAdmin: BrowserFixtureAuthAdmin;
  provisioning: {
    /** Must only INSERT a new organization; existing slug/id is a failure. */
    createOrganization(input: {
      id: string;
      slug: string;
      display_name: string;
      legal_name: string;
      timezone: "America/Bahia";
      locale: "pt-BR";
      onboarded_at: string;
    }): Promise<{ id: string }>;
    createMembership(input: {
      organization_id: string;
      user_id: string;
      role: "agent";
      accepted_at: string;
    }): Promise<void>;
    createConnection(input: {
      organization_id: string;
      fixture_id: string;
      identifier_key_version: string;
    }): Promise<{ id: string }>;
    /** Owner-only catalog/config provisioning; no public endpoint or worker grant is introduced here. */
    createCatalog(input: JourneyFixtureCatalog): Promise<void>;
    createConfiguration(input: JourneyConfiguration): Promise<void>;
    /** Opt-in somente no tenant recém-criado; nunca seed/upsert/grant. */
    createSavedViewLimits?(input: {
      organization_id: string;
      limits: JourneyFixtureSavedViewLimits;
    }): Promise<void>;
    /** Read back tenant, single membership, connection, catalog and configuration exactly. */
    verifyProvisioned(input: {
      organization_id: string;
      user_id: string;
      catalog: JourneyFixtureCatalog;
      configuration: JourneyConfiguration;
      saved_view_limits?: JourneyFixtureSavedViewLimits;
    }): Promise<boolean>;
  };
  /** Deve verificar evidência exclusiva ou aprovação humana específica de exceção,
   * migrations e retenção no ambiente compartilhado; metadata não concede autoridade. */
  authorizeApply(input: {
    fixture_id: string;
    requested_target_kind: JourneyFixtureTargetKind;
    parameters: JourneyFixtureParameters;
    saved_view_limits?: JourneyFixtureSavedViewLimits;
    retain_partial_state: true;
  }): Promise<JourneyFixtureEnvironment | null>;
}
export type JourneyFixtureParameters = z.infer<typeof parametersSchema>;
export interface JourneyFixtureOptions {
  argv?: readonly string[];
  fixtureId?: string;
  requested_target_kind: JourneyFixtureTargetKind;
  parameters: JourneyFixtureParameters;
  saved_view_limits?: JourneyFixtureSavedViewLimits;
  password?: string;
  now?: () => Date;
}
export interface JourneyFixtureReceipt {
  mode: "dry_run" | "applied" | "partial";
  requested_target_kind: JourneyFixtureTargetKind;
  approved_target?: JourneyFixtureApprovedTarget;
  fixture_id: string;
  organization_id: string;
  organization_slug: string;
  user_id?: string;
  connection_id?: string;
  funnel_version_id: string;
  saved_view_limits?: JourneyFixtureSavedViewLimits;
  retention: "explicit_T13_authorization_required";
  planned_counts: { identities: 2; entries: 2; destinations: 1; events: 2 };
  attempted: string[];
  completed: string[];
}
export class JourneyFixtureFailure extends Error {
  constructor(
    readonly receipt: JourneyFixtureReceipt,
    readonly stage: string,
  ) {
    super("journey_fixture_apply_failed");
  }
}
function localOrigin(value: string): boolean {
  try {
    const u = new URL(value);
    return (
      u.protocol === "http:" &&
      locals.has(u.hostname.replace(/^\[|\]$/g, "")) &&
      u.origin === value &&
      !u.username &&
      !u.password
    );
  } catch {
    return false;
  }
}
/** No authority from options. All adapters are trusted server code; no ambient env is read. */
export async function runJourneyBrowserFixture(
  options: JourneyFixtureOptions,
  deps: JourneyFixtureDependencies,
): Promise<JourneyFixtureReceipt> {
  const requestedTarget = journeyFixtureTargetKindSchema.safeParse(options.requested_target_kind);
  const parameters = parametersSchema.safeParse(options.parameters);
  const limits = journeyFixtureSavedViewLimitsSchema
    .optional()
    .safeParse(options.saved_view_limits);
  const fixture = uuidSchema.safeParse(options.fixtureId ?? randomUUID());
  const now = (options.now ?? (() => new Date()))();
  if (
    !requestedTarget.success ||
    !parameters.success ||
    !limits.success ||
    !fixture.success ||
    !Number.isFinite(now.getTime())
  )
    throw new Error("journey_fixture_invalid_options");
  const receipt: JourneyFixtureReceipt = {
    mode: "dry_run",
    requested_target_kind: requestedTarget.data,
    fixture_id: fixture.data,
    organization_id: randomUUID(),
    organization_slug: `journey-browser-${fixture.data}`,
    funnel_version_id: randomUUID(),
    retention: "explicit_T13_authorization_required",
    ...(limits.data ? { saved_view_limits: limits.data } : {}),
    planned_counts: { identities: 2, entries: 2, destinations: 1, events: 2 },
    attempted: [],
    completed: [],
  };
  if (!options.argv?.includes("--apply")) return receipt;
  if (typeof options.password !== "string" || options.password.length < 12)
    throw new Error("journey_fixture_invalid_options");
  let environment: JourneyFixtureEnvironment | null;
  try {
    environment = await deps.authorizeApply({
      fixture_id: receipt.fixture_id,
      requested_target_kind: receipt.requested_target_kind,
      parameters: { ...parameters.data },
      ...(limits.data ? { saved_view_limits: { ...limits.data } } : {}),
      retain_partial_state: true,
    });
  } catch {
    throw new Error("journey_fixture_environment_unavailable");
  }
  const parsedEnvironment = journeyFixtureEnvironmentSchema.safeParse(environment);
  if (
    !parsedEnvironment.success ||
    !journeyFixtureTargetMatches(parsedEnvironment.data, requestedTarget.data, receipt.fixture_id)
  )
    throw new Error("journey_fixture_environment_forbidden");
  environment = parsedEnvironment.data;
  const actual = deps.database.connectionParameters;
  if (
    !environment ||
    !environment.environment_id?.trim() ||
    !localOrigin(environment.app_origin) ||
    !localOrigin(environment.auth_origin) ||
    !actual ||
    !locals.has(actual.host) ||
    environment.database.host !== actual.host ||
    environment.database.port !== actual.port ||
    environment.database.name !== actual.database ||
    !Number.isInteger(actual.port) ||
    actual.port < 1 ||
    actual.port > 65535 ||
    !actual.database
  )
    throw new Error("journey_fixture_environment_forbidden");
  if (
    ![
      deps.database.query,
      deps.authAdmin?.createUser,
      deps.provisioning?.createOrganization,
      deps.provisioning?.createMembership,
      deps.provisioning?.createConnection,
      deps.provisioning?.createCatalog,
      deps.provisioning?.createConfiguration,
      deps.provisioning?.verifyProvisioned,
      ...(limits.data ? [deps.provisioning?.createSavedViewLimits] : []),
    ].every((f) => typeof f === "function")
  )
    throw new Error("journey_fixture_adapters_required");
  receipt.approved_target = environment.approved_target;
  receipt.mode = "partial";
  let stage = "organization";
  const step = async <T>(name: string, action: () => Promise<T>): Promise<T> => {
    stage = name;
    receipt.attempted.push(name);
    const result = await action();
    receipt.completed.push(name);
    return result;
  };
  try {
    const org = await step("organization", () =>
      deps.provisioning.createOrganization({
        id: receipt.organization_id,
        slug: receipt.organization_slug,
        display_name: "Jornada sintética T13",
        legal_name: "Jornada sintética T13",
        timezone: "America/Bahia",
        locale: "pt-BR",
        onboarded_at: now.toISOString(),
      }),
    );
    if (uuidSchema.parse(org.id) !== receipt.organization_id) throw new Error("invalid");
    const user = await step("user", () =>
      deps.authAdmin.createUser({
        email: `${receipt.organization_slug}@example.invalid`,
        password: options.password!,
        email_confirm: true,
        user_metadata: { full_name: "Agente sintético T13" },
      }),
    );
    receipt.user_id = uuidSchema.parse(user.id);
    await step("membership", () =>
      deps.provisioning.createMembership({
        organization_id: receipt.organization_id,
        user_id: receipt.user_id!,
        role: "agent",
        accepted_at: now.toISOString(),
      }),
    );
    const identifier_key_version = "journey.browser-fixture.hmac.v1";
    const connection = await step("connection", () =>
      deps.provisioning.createConnection({
        organization_id: receipt.organization_id,
        fixture_id: receipt.fixture_id,
        identifier_key_version,
      }),
    );
    receipt.connection_id = uuidSchema.parse(connection.id);
    const scope = { organizationId: receipt.organization_id, connectionId: receipt.connection_id };
    const keys: Fingerprint360Keys = {
      encryptionKey: randomBytes(32),
      encryptionKeyVersion: "journey.browser-fixture.enc.v1",
      identifierKey: randomBytes(32),
      identifierKeyVersion: identifier_key_version,
    };
    const origin = new Date(now.getTime() - 600_000).toISOString();
    const at = (offset: number) => new Date(now.getTime() - 300_000 + offset).toISOString();
    const site = randomUUID(),
      binding = randomUUID();
    const routes = ["/aplicacao-vsl-v2", "/aplicacao-form-v2"] as const;
    const pages = routes.map(() => ({
      site_id: site,
      page_id: randomUUID(),
      page_version_id: randomUUID(),
    }));
    const catalog: JourneyFixtureCatalog = {
      organization_id: scope.organizationId,
      connection_id: scope.connectionId,
      site_id: site,
      binding_id: binding,
      owner_key: "journey-browser-fixture",
      version: "journey.browser-fixture.v1",
      clock_domain: "journey.browser-fixture.clock.v1",
      pages: pages.map((page, i) => ({
        page,
        route_reference: fingerprint360Reference(scope, keys, "arrival_route", routes[i]!),
        identifier_key_version,
        valid_from: origin,
      })),
    };
    const retentionVersion = "journey.browser-fixture.retention.v1";
    const config = journeyConfigurationSchema.parse({
      organization_id: scope.organizationId,
      connection_id: scope.connectionId,
      funnel_version_id: receipt.funnel_version_id,
      configuration_version: "journey.browser-fixture.v1",
      analytic_origin: origin,
      policy: {
        version: "journey.browser-fixture.policy.v1",
        window_ms: parameters.data.window_ms,
        interval: "half_open",
        reentry: "first_eligible_anchor",
        reach: "strictly_after_anchor",
        time_basis: "client_occurred_at",
        identity_scope: "organization_connection_technical_identity_funnel",
      },
      entry_pages: [pages[0]],
      target_pages: [pages[1]],
      known_history_gaps: [],
      retention: {
        version: retentionVersion,
        run_ttl_ms: parameters.data.run_ttl_ms,
        cursor_ttl_ms: parameters.data.cursor_ttl_ms,
      },
      versions: { ...JOURNEY_RETAINED_VERSIONS, retention: retentionVersion },
      labels: pages.map((page, i) => ({
        page: analyticsPageKey(page),
        label: i === 0 ? "Entrada sintética" : "Destino sintético",
      })),
      investigator_catalog: ANALYTICS_INVESTIGATOR_CATALOG,
    });
    await step("catalog", () => deps.provisioning.createCatalog(catalog));
    await step("configuration", () => deps.provisioning.createConfiguration(config));
    if (limits.data)
      await step("saved_view_limits", () =>
        deps.provisioning.createSavedViewLimits!({
          organization_id: scope.organizationId,
          limits: { ...limits.data! },
        }),
      );
    const verified = await step("readback", () =>
      deps.provisioning.verifyProvisioned({
        organization_id: scope.organizationId,
        user_id: receipt.user_id!,
        catalog,
        configuration: config,
        ...(limits.data ? { saved_view_limits: { ...limits.data } } : {}),
      }),
    );
    if (verified !== true) throw new Error("invalid");
    const repository = new PostgresFingerprint360Repository(deps.database, identifier_key_version);
    for (const i of [0, 1]) {
      const body = {
        event_id: `journey-${receipt.fixture_id}-${i}`,
        timestamp: Date.parse(at(i * 1000)),
        identification: {
          visitor_id: `journey-synthetic-${receipt.fixture_id}-${i}`,
          visitor_found: false,
          confidence: { score: 0 },
        },
        browser_details: { browser_name: "chrome", device: "desktop", os: "linux" },
        incognito: false,
        vpn: false,
        proxy: false,
        suspect_score: 0,
      };
      const arrival = (target: boolean) => ({
        occurrenceId: `journey-${receipt.fixture_id}-${i}-${target ? "target" : "entry"}`,
        occurredAt: at(i * 1000 + (target ? 15_000 : 0)),
        evidenceKind: "cp_explicit_arrival" as const,
        pagePath: routes[target ? 1 : 0],
        pageSource: { bindingId: binding, route: routes[target ? 1 : 0] },
        attribution: { source: "direct" as const, medium: "none" as const },
      });
      const input: Fingerprint360IngressInput = {
        ...scope,
        ...keys,
        apiFormat: "v4",
        fidelity: "semantic_json",
        adapterVersion: "journey.browser-fixture.adapter.v1",
        deliveryId: `journey-${receipt.fixture_id}-${i}`,
        body: Buffer.from(JSON.stringify(body)),
        arrivals: i === 0 ? [arrival(false), arrival(true)] : [arrival(false)],
      };
      const result = await step(`event_${i}`, () => ingestFingerprint360(repository, input));
      if (result.status !== "processed") throw new Error("invalid");
    }
    receipt.mode = "applied";
    return receipt;
  } catch {
    throw new JourneyFixtureFailure(receipt, stage);
  }
}
