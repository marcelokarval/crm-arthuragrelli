/** Injectable operational preparation; no CLI/bootstrap, env, pool, endpoint or service lifecycle. */
import { createHash } from "node:crypto";
import { z } from "zod";
import type { SupabaseClient } from "@supabase/supabase-js";
import { journeyConfigurationSchema } from "../lib/agrelli/journey/analytics/configuration-contract";
import {
  runJourneyBrowserFixture,
  JourneyFixtureFailure,
  journeyFixtureSavedViewLimitsSchema,
  journeyFixtureEnvironmentSchema,
  journeyFixtureTargetMatches,
  type JourneyFixtureSavedViewLimits,
  type JourneyFixtureDependencies,
  type JourneyFixtureEnvironment,
  type JourneyFixtureOptions,
  type JourneyFixtureReceipt,
} from "./agrelli-journey-browser-fixture";

type OwnerClient = JourneyFixtureDependencies["database"] & { release(): void };
export interface JourneyOperationalContext {
  /** Existing canonical client supplied by an authorized bootstrap; never constructed here. */
  admin: SupabaseClient;
  authorizeApply: JourneyFixtureDependencies["authorizeApply"];
  /** Dedicated owner connection explicitly authorized for the synthetic target only. */
  connectOwner(): Promise<OwnerClient>;
}
const hash = (value: string) => createHash("sha256").update(value).digest("hex");
const canonical = (value: unknown): string =>
  JSON.stringify(value, (_key, v) =>
    v && typeof v === "object" && !Array.isArray(v)
      ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => a.localeCompare(b)))
      : v,
  );
async function transaction<T>(
  client: OwnerClient,
  action: () => Promise<T>,
  worker = false,
): Promise<T> {
  await client.query("begin");
  try {
    if (worker) await client.query("set local role agrelli_worker");
    const result = await action();
    await client.query("commit");
    return result;
  } catch {
    await client.query("rollback").catch(() => undefined);
    throw new Error("journey_fixture_storage_unavailable");
  }
}
/** Bound to one approved invocation. Returned adapters never expose the canonical admin client. */
function operationalDependencies(
  client: OwnerClient,
  context: JourneyOperationalContext,
  environment: JourneyFixtureEnvironment,
  approvedLimits?: JourneyFixtureSavedViewLimits,
): JourneyFixtureDependencies {
  let organization:
    Parameters<JourneyFixtureDependencies["provisioning"]["createOrganization"]>[0] | undefined;
  let userId: string | undefined;
  let connectionId: string | undefined;
  let connectionExpected: Record<string, unknown> | undefined;
  const owned = (org: string) => {
    if (!organization || organization.id !== org)
      throw new Error("journey_fixture_scope_forbidden");
  };
  return {
    database: client,
    authorizeApply: async () => environment,
    authAdmin: {
      createUser: async (input) => {
        if (!organization || input.email !== `${organization.slug}@example.invalid`)
          throw new Error("journey_fixture_scope_forbidden");
        const response = await context.admin.auth.admin.createUser(input);
        if (response.error || !response.data.user)
          throw new Error("journey_fixture_auth_unavailable");
        userId = z.uuid().parse(response.data.user.id);
        return { id: userId };
      },
    },
    provisioning: {
      createOrganization: async (input) => {
        if (organization || !/^journey-browser-[0-9a-f-]{36}$/.test(input.slug))
          throw new Error("journey_fixture_scope_forbidden");
        const response = await client.query(
          "insert into public.organizations(id,slug,display_name,legal_name,timezone,locale,onboarded_at) values($1::uuid,$2,$3,$4,$5,$6,$7::timestamptz) returning id",
          [
            input.id,
            input.slug,
            input.display_name,
            input.legal_name,
            input.timezone,
            input.locale,
            input.onboarded_at,
          ],
        );
        if (response.rows.length !== 1 || response.rows[0]?.id !== input.id)
          throw new Error("journey_fixture_storage_unavailable");
        organization = input;
        return { id: input.id };
      },
      createMembership: async (input) => {
        owned(input.organization_id);
        if (input.role !== "agent" || input.user_id !== userId)
          throw new Error("journey_fixture_scope_forbidden");
        await client.query(
          "insert into public.user_organizations(user_id,organization_id,role,accepted_at) values($1::uuid,$2::uuid,$3,$4::timestamptz)",
          [input.user_id, input.organization_id, input.role, input.accepted_at],
        );
      },
      createConnection: async (input) => {
        owned(input.organization_id);
        const result = await transaction(
          client,
          () =>
            client.query(
              "select public.agrelli_provider_connection_360_v1($1::uuid,$2::text,$3::text,$4::text,$5::text) id",
              [
                input.organization_id,
                hash(`workspace:${input.fixture_id}`),
                hash(`environment:${input.fixture_id}`),
                "us",
                input.identifier_key_version,
              ],
            ),
          true,
        );
        if (result.rows.length !== 1) throw new Error("journey_fixture_storage_unavailable");
        connectionId = z.uuid().parse(result.rows[0]?.id);
        connectionExpected = {
          id: connectionId,
          provider: "fingerprint",
          workspace_reference: hash(`workspace:${input.fixture_id}`),
          environment_reference: hash(`environment:${input.fixture_id}`),
          region: "us",
          identifier_key_version: input.identifier_key_version,
          enabled: true,
        };
        return { id: connectionId };
      },
      createCatalog: async (c) => {
        owned(c.organization_id);
        if (c.connection_id !== connectionId) throw new Error("journey_fixture_scope_forbidden");
        await transaction(client, async () => {
          await client.query(
            "insert into agrelli_journey.sites(organization_id,id,owner_key) values($1::uuid,$2::uuid,$3)",
            [c.organization_id, c.site_id, c.owner_key],
          );
          await client.query(
            "insert into agrelli_journey.site_connection_bindings(organization_id,id,connection_id,site_id,version,clock_domain) values($1::uuid,$2::uuid,$3::uuid,$4::uuid,$5,$6)",
            [
              c.organization_id,
              c.binding_id,
              c.connection_id,
              c.site_id,
              c.version,
              c.clock_domain,
            ],
          );
          for (const p of c.pages) {
            await client.query(
              "insert into agrelli_journey.page_definitions(organization_id,site_id,id) values($1::uuid,$2::uuid,$3::uuid)",
              [c.organization_id, c.site_id, p.page.page_id],
            );
            await client.query(
              "insert into agrelli_journey.page_versions(organization_id,id,site_id,page_id,binding_id,connection_id,route_reference,identifier_key_version,catalog_version,valid_from) values($1::uuid,$2::uuid,$3::uuid,$4::uuid,$5::uuid,$6::uuid,$7,$8,$9,$10::timestamptz)",
              [
                c.organization_id,
                p.page.page_version_id,
                c.site_id,
                p.page.page_id,
                c.binding_id,
                c.connection_id,
                p.route_reference,
                p.identifier_key_version,
                c.version,
                p.valid_from,
              ],
            );
          }
        });
      },
      createConfiguration: async (input) => {
        const config = journeyConfigurationSchema.parse(input);
        owned(config.organization_id);
        if (config.connection_id !== connectionId)
          throw new Error("journey_fixture_scope_forbidden");
        await transaction(client, () =>
          client.query(
            "insert into agrelli_journey.analytics_configurations(organization_id,id,connection_id,configuration) values($1::uuid,$2::uuid,$3::uuid,$4::jsonb)",
            [
              config.organization_id,
              config.funnel_version_id,
              config.connection_id,
              JSON.stringify(config),
            ],
          ),
        );
      },
      createSavedViewLimits: async (input) => {
        owned(input.organization_id);
        const limits = journeyFixtureSavedViewLimitsSchema.parse(input.limits);
        if (!approvedLimits || canonical(limits) !== canonical(approvedLimits))
          throw new Error("journey_fixture_scope_forbidden");
        await transaction(client, () =>
          client.query(
            "insert into agrelli_journey.saved_view_limits(organization_id,configuration_version,max_pending_reservations,max_pending_operations,max_views,capacity_revision) values($1::uuid,$2,$3::bigint,$4::bigint,$5::bigint,$6::bigint)",
            [
              input.organization_id,
              limits.configuration_version,
              limits.max_pending_reservations,
              limits.max_pending_operations,
              limits.max_views,
              0,
            ],
          ),
        );
      },
      verifyProvisioned: async (input) => {
        owned(input.organization_id);
        if (input.user_id !== userId || input.catalog.connection_id !== connectionId) return false;
        const org = organization!;
        const rest = await context.admin
          .from("organizations")
          .select("id,slug,display_name,legal_name,timezone,locale,onboarded_at")
          .eq("id", org.id)
          .single();
        if (
          rest.error ||
          !rest.data ||
          rest.data.id !== org.id ||
          rest.data.slug !== org.slug ||
          rest.data.display_name !== org.display_name ||
          rest.data.legal_name !== org.legal_name ||
          rest.data.timezone !== org.timezone ||
          rest.data.locale !== org.locale ||
          new Date(rest.data.onboarded_at).toISOString() !== org.onboarded_at
        )
          return false;
        const auth = await context.admin.auth.admin.getUserById(userId!);
        if (
          auth.error ||
          auth.data.user?.id !== userId ||
          auth.data.user.email !== `${org.slug}@example.invalid`
        )
          return false;
        const authPg = await client.query("select id from auth.users where id=$1::uuid", [userId]);
        if (authPg.rows.length !== 1 || authPg.rows[0]?.id !== userId) return false;
        const members = await client.query(
          "select user_id,organization_id,role,accepted_at from public.user_organizations where user_id=$1::uuid or organization_id=$2::uuid",
          [userId, org.id],
        );
        if (
          members.rows.length !== 1 ||
          members.rows[0]?.user_id !== userId ||
          members.rows[0]?.organization_id !== org.id ||
          members.rows[0]?.role !== "agent" ||
          new Date(members.rows[0]?.accepted_at as string).toISOString() !== org.onboarded_at
        )
          return false;
        const c = input.catalog;
        const conn = await client.query(
          "select id,provider,workspace_reference,environment_reference,region,identifier_key_version,enabled from integration.provider_connections where organization_id=$1::uuid",
          [org.id],
        );
        if (canonical(conn.rows) !== canonical([connectionExpected])) return false;
        const sites = await client.query(
          "select id,owner_key from agrelli_journey.sites where organization_id=$1::uuid",
          [org.id],
        );
        if (canonical(sites.rows) !== canonical([{ id: c.site_id, owner_key: c.owner_key }]))
          return false;
        const bindings = await client.query(
          "select id,connection_id,site_id,version,clock_domain from agrelli_journey.site_connection_bindings where organization_id=$1::uuid",
          [org.id],
        );
        if (
          canonical(bindings.rows) !==
          canonical([
            {
              id: c.binding_id,
              connection_id: c.connection_id,
              site_id: c.site_id,
              version: c.version,
              clock_domain: c.clock_domain,
            },
          ])
        )
          return false;
        const definitions = await client.query(
          "select site_id,id from agrelli_journey.page_definitions where organization_id=$1::uuid order by id",
          [org.id],
        );
        const expectedDefs = c.pages
          .map((p) => ({ site_id: c.site_id, id: p.page.page_id }))
          .sort((a, b) => a.id.localeCompare(b.id));
        if (canonical(definitions.rows) !== canonical(expectedDefs)) return false;
        const versions = await client.query(
          "select id,site_id,page_id,binding_id,connection_id,route_reference,identifier_key_version,catalog_version,valid_from,valid_to,revoked,supersedes_version_id from agrelli_journey.page_versions where organization_id=$1::uuid order by id",
          [org.id],
        );
        const expectedVersions = c.pages
          .map((p) => ({
            id: p.page.page_version_id,
            site_id: c.site_id,
            page_id: p.page.page_id,
            binding_id: c.binding_id,
            connection_id: c.connection_id,
            route_reference: p.route_reference,
            identifier_key_version: p.identifier_key_version,
            catalog_version: c.version,
            valid_from: p.valid_from,
            valid_to: null,
            revoked: false,
            supersedes_version_id: null,
          }))
          .sort((a, b) => a.id.localeCompare(b.id));
        const actualVersions = versions.rows.map((row) => ({
          ...row,
          valid_from: new Date(row.valid_from as string).toISOString(),
        }));
        if (canonical(actualVersions) !== canonical(expectedVersions)) return false;
        const configs = await client.query(
          "select id,connection_id,configuration from agrelli_journey.analytics_configurations where organization_id=$1::uuid",
          [org.id],
        );
        if (approvedLimits) {
          if (canonical(input.saved_view_limits) !== canonical(approvedLimits)) return false;
          const limits = await client.query(
            "select organization_id,configuration_version,max_pending_reservations,max_pending_operations,max_views,capacity_revision from agrelli_journey.saved_view_limits where organization_id=$1::uuid",
            [org.id],
          );
          const expected = { organization_id: org.id, ...approvedLimits, capacity_revision: 0 };
          // pg retorna bigint como string; comparar representações exatas sem arredondamento.
          const normalized = limits.rows.map((row) => ({
            ...row,
            max_pending_reservations: String(row.max_pending_reservations),
            max_pending_operations: String(row.max_pending_operations),
            max_views: String(row.max_views),
            capacity_revision: String(row.capacity_revision),
          }));
          if (
            canonical(normalized) !==
            canonical([
              {
                ...expected,
                max_pending_reservations: "8",
                max_pending_operations: "8",
                max_views: "4",
                capacity_revision: "0",
              },
            ])
          )
            return false;
        } else if (input.saved_view_limits !== undefined) return false;
        return (
          canonical(configs.rows) ===
          canonical([
            {
              id: input.configuration.funnel_version_id,
              connection_id: connectionId,
              configuration: input.configuration,
            },
          ])
        );
      },
    },
  };
}
/** Not an autonomous command: caller owns canonical clients, credentials, target proof and authorization. */
export async function runAuthorizedJourneyFixture(
  options: JourneyFixtureOptions,
  context: JourneyOperationalContext,
): Promise<JourneyFixtureReceipt> {
  // Snapshot antes do primeiro await: o callback não pode reescrever a invocação validada.
  const invocation: JourneyFixtureOptions = {
    ...options,
    argv: options.argv ? [...options.argv] : undefined,
    parameters: { ...options.parameters },
    saved_view_limits: options.saved_view_limits
      ? { ...options.saved_view_limits }
      : options.saved_view_limits,
  };
  const plan = await runJourneyBrowserFixture(
    { ...invocation, argv: [] },
    {} as JourneyFixtureDependencies,
  );
  if (!invocation.argv?.includes("--apply")) return plan;
  if (typeof invocation.password !== "string" || invocation.password.length < 12)
    throw new Error("journey_fixture_invalid_options");
  let environment: JourneyFixtureEnvironment | null;
  try {
    environment = await context.authorizeApply({
      fixture_id: plan.fixture_id,
      requested_target_kind: plan.requested_target_kind,
      parameters: { ...invocation.parameters },
      ...(plan.saved_view_limits ? { saved_view_limits: { ...plan.saved_view_limits } } : {}),
      retain_partial_state: true,
    });
  } catch {
    throw new Error("journey_fixture_environment_unavailable");
  }
  const parsedEnvironment = journeyFixtureEnvironmentSchema.safeParse(environment);
  if (
    !parsedEnvironment.success ||
    !journeyFixtureTargetMatches(
      parsedEnvironment.data,
      plan.requested_target_kind,
      plan.fixture_id,
    )
  )
    throw new Error("journey_fixture_environment_forbidden");
  environment = parsedEnvironment.data;
  let client: OwnerClient;
  try {
    client = await context.connectOwner();
  } catch {
    throw new Error("journey_fixture_storage_unavailable");
  }
  let result: JourneyFixtureReceipt | undefined;
  let failure: unknown;
  try {
    result = await runJourneyBrowserFixture(
      {
        ...invocation,
        requested_target_kind: plan.requested_target_kind,
        fixtureId: plan.fixture_id,
        saved_view_limits: plan.saved_view_limits,
      },
      operationalDependencies(client, context, environment, plan.saved_view_limits),
    );
  } catch (error) {
    failure =
      error instanceof JourneyFixtureFailure
        ? error
        : new Error("journey_fixture_preflight_failed");
  } finally {
    try {
      client.release();
    } catch {
      if (failure instanceof JourneyFixtureFailure)
        Object.assign(failure, { release_failed: true });
      else if (result)
        failure = Object.assign(
          new JourneyFixtureFailure({ ...result, mode: "partial" }, "release"),
          { release_failed: true },
        );
      else failure = new Error("journey_fixture_release_failed");
    }
  }
  if (failure) throw failure;
  return result!;
}
