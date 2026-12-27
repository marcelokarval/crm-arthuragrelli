/**
 * Seed sintético FP360 para validar a tela autenticada.
 *
 * É uma biblioteca injetável de propósito: não lê env, não cria clients,
 * não inicia conexão e não executa sozinha. O chamador deve converter a
 * presença literal de `--apply` em `applyFlagPresent: true` e injetar o pg
 * client efetivamente conectado a localhost e os adapters Auth Admin.
 * Cada execução cria estado novo; não procura, atualiza nem remove usuários.
 */
import { createHash, randomBytes, randomUUID } from "node:crypto";
import {
  ingestFingerprint360,
  type Fingerprint360IngressInput,
} from "../lib/agrelli/fingerprint/360/ingest";
import {
  PostgresFingerprint360Repository,
  refreshFingerprint360Projections,
} from "../lib/agrelli/fingerprint/360/postgres";

const ENCRYPTION_KEY_VERSION = "browser-fixture.enc.v1";
const IDENTIFIER_KEY_VERSION = "browser-fixture.hmac.v1";
const ADAPTER_VERSION = "browser-fixture.adapter.v1";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/iu;
const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "::1"]);

export interface BrowserFixtureQueryClient {
  query(sql: string, values?: unknown[]): Promise<{ rows: Record<string, unknown>[] }>;
  /** Host exposto pelo próprio pg Client/PoolClient, não inferido de env/URL. */
  connectionParameters?: { host?: string };
}

export interface BrowserFixtureAuthAdmin {
  createUser(input: {
    email: string;
    password: string;
    email_confirm: true;
    user_metadata: { full_name: string };
  }): Promise<{ id: string }>;
}

export interface BrowserFixtureDataAdmin {
  createOrganization(input: {
    slug: string;
    display_name: string;
    legal_name: string;
    timezone: "America/Bahia";
    locale: "pt-BR";
    onboarded_at: string;
  }): Promise<{ id: string }>;
  createMembership(input: {
    user_id: string;
    organization_id: string;
    role: "agent";
    accepted_at: string;
  }): Promise<void>;
}

export interface BrowserFixtureDependencies {
  database: BrowserFixtureQueryClient;
  authAdmin: BrowserFixtureAuthAdmin;
  dataAdmin: BrowserFixtureDataAdmin;
}

export interface BrowserFixtureOptions {
  /** Argumentos literais do chamador; aplicação exige item exatamente `--apply`. */
  argv?: readonly string[];
  fixtureId?: string;
  /** Senha efêmera fornecida pelo chamador; nunca é persistida ou devolvida. */
  password?: string;
  now?: () => Date;
  uuid?: () => string;
}

export interface BrowserFixtureResult {
  mode: "dry_run" | "applied";
  fixtureId: string;
  organizationSlug: string;
  organizationId?: string;
  userId?: string;
  connectionId?: string;
  plannedCounts?: { events: number; arrivals: number; providerErrors: number };
  counts?: { events: number; arrivals: number; providerErrors: number; pendingCoverage: number };
}

function safeUuid(value: unknown): value is string {
  return typeof value === "string" && UUID.test(value);
}

function safeLocalHost(client: BrowserFixtureQueryClient): boolean {
  const host = client.connectionParameters?.host;
  return typeof host === "string" && LOCAL_HOSTS.has(host.toLowerCase());
}

function digest(value: string): string {
  return createHash("sha256").update(value, "utf8").digest("hex");
}

function sampleInputs(
  now: Date,
  scope: { organizationId: string; connectionId: string },
  keys: {
    encryptionKey: Uint8Array;
    identifierKey: Uint8Array;
  },
): Fingerprint360IngressInput[] {
  const baseTime = now.getTime() - 60_000;
  const isoTime = new Date(baseTime).toISOString();
  const v3 = {
    products: {
      identification: {
        data: {
          requestId: "fp360-browser-v3-event",
          visitorId: "synthetic-browser-v3",
          timestamp: baseTime,
          time: isoTime,
          visitorFound: false,
          confidence: { score: 0 },
          incognito: false,
          browserDetails: {
            browserName: "chrome",
            browserMajorVersion: "120",
            device: "desktop",
            os: "linux",
            osVersion: "6.8",
          },
        },
      },
      ipInfo: { data: { v4: { geolocation: { country: { code: "BR" } } } } },
      vpn: { error: { code: "synthetic_provider_error" }, data: { result: false } },
      proxy: { data: { result: false, mlScore: 0 } },
      suspectScore: { data: { result: 0 } },
      velocity: { data: { events: { intervals: { "5m": 0 } } } },
    },
  };
  const v4 = {
    event_id: "fp360-browser-v4-event",
    timestamp: null,
    identification: { visitor_id: null, visitor_found: false, confidence: { score: 0 } },
    browser_details: { browser_name: "safari", device: "mobile", os: "ios", os_version: "17.4" },
    ip_info: { v4: { geolocation: { country_code: "BR" } } },
    suspect_score: 0,
    incognito: false,
    vpn: null,
    proxy: false,
    velocity: { events: { "5_minutes": 0 } },
    synthetic_schema_drift: { pending: true },
  };
  const common = {
    ...scope,
    encryptionKey: keys.encryptionKey,
    encryptionKeyVersion: ENCRYPTION_KEY_VERSION,
    identifierKey: keys.identifierKey,
    identifierKeyVersion: IDENTIFIER_KEY_VERSION,
    adapterVersion: ADAPTER_VERSION,
    fidelity: "semantic_json" as const,
  };
  return [
    {
      ...common,
      apiFormat: "v3",
      deliveryId: "browser-fixture-v3-delivery",
      body: Buffer.from(JSON.stringify(v3), "utf8"),
      arrivals: [
        {
          occurrenceId: "browser-fixture-v3-arrival-vsl",
          occurredAt: isoTime,
          evidenceKind: "cp_explicit_arrival",
          pagePath: "/aplicacao-vsl-v2",
          attribution: {
            source: "meta",
            medium: "paid_social",
            campaignId: "synthetic-campaign-v3",
          },
        },
        {
          occurrenceId: "browser-fixture-v3-arrival-form",
          occurredAt: new Date(baseTime + 15_000).toISOString(),
          evidenceKind: "cp_explicit_arrival",
          pagePath: "/aplicacao-form-v2",
          attribution: {
            source: "meta",
            medium: "paid_social",
            campaignId: "synthetic-campaign-v3",
          },
        },
      ],
    },
    {
      ...common,
      apiFormat: "v4",
      deliveryId: "browser-fixture-v4-delivery",
      body: Buffer.from(JSON.stringify(v4), "utf8"),
      arrivals: [
        {
          occurrenceId: "browser-fixture-v4-arrival",
          occurredAt: new Date(baseTime + 1_000).toISOString(),
          evidenceKind: "cp_explicit_arrival",
          pagePath: "/aplicacao-form-v2",
          attribution: { source: "direct", medium: "none", campaignId: "synthetic-campaign-v4" },
        },
      ],
    },
  ];
}

async function createConnection(
  client: BrowserFixtureQueryClient,
  organizationId: string,
  fixtureId: string,
): Promise<string> {
  await client.query("begin");
  try {
    await client.query("set local role agrelli_worker");
    const result = await client.query(
      "select public.agrelli_provider_connection_360_v1($1::uuid,$2::text,$3::text,$4::text,$5::text) as id",
      [
        organizationId,
        digest(`workspace:${fixtureId}`),
        digest(`environment:${fixtureId}`),
        "us",
        IDENTIFIER_KEY_VERSION,
      ],
    );
    const id = result.rows[0]?.id;
    if (!safeUuid(id)) throw new Error("invalid");
    await client.query("commit");
    return id;
  } catch {
    await client.query("rollback").catch(() => undefined);
    throw new Error("fp360_fixture_connection_failed");
  }
}

/**
 * Dry-run é o default. Aplicar exige `--apply` literal nos argumentos e valida
 * o host da conexão pg injetada antes de qualquer escrita Auth/Admin. Corpos/key material são sintéticos e ficam em
 * memória; a ingestão usa o bridge/RPC de produção. O tamanho dos corpos fica
 * abaixo do limite de 10 MiB do artefato. Falhas parciais deixam fixture
 * identificável para decisão/limpeza manual; não há DELETE automático.
 */
export async function runFingerprint360BrowserFixture(
  options: BrowserFixtureOptions,
  dependencies: BrowserFixtureDependencies,
): Promise<BrowserFixtureResult> {
  const uuid = options.uuid ?? randomUUID;
  const fixtureId = options.fixtureId ?? uuid();
  if (!safeUuid(fixtureId)) throw new Error("fp360_fixture_invalid_options");
  const organizationSlug = `fp360-browser-${fixtureId}`;
  const plannedCounts = { events: 2, arrivals: 3, providerErrors: 1 };

  const apply = options.argv?.includes("--apply") === true;
  if (!apply) return { mode: "dry_run", fixtureId, organizationSlug, plannedCounts };
  if (typeof options.password !== "string" || options.password.length < 12) {
    throw new Error("fp360_fixture_invalid_options");
  }
  if (!safeLocalHost(dependencies.database)) {
    throw new Error("fp360_fixture_apply_requires_explicit_localhost");
  }
  if (!dependencies.authAdmin || !dependencies.dataAdmin || !dependencies.database) {
    throw new Error("fp360_fixture_dependencies_required");
  }

  const now = options.now ?? (() => new Date());
  const timestamp = now().toISOString();
  const email = `${organizationSlug}@example.invalid`;
  let organization: { id: string };
  try {
    organization = await dependencies.dataAdmin.createOrganization({
      slug: organizationSlug,
      display_name: `FP360 Browser Fixture ${fixtureId}`,
      legal_name: `FP360 Browser Fixture ${fixtureId}`,
      timezone: "America/Bahia",
      locale: "pt-BR",
      onboarded_at: timestamp,
    });
    if (!safeUuid(organization.id)) throw new Error("invalid");
  } catch {
    throw new Error("fp360_fixture_organization_failed");
  }

  let user: { id: string };
  try {
    user = await dependencies.authAdmin.createUser({
      email,
      password: options.password,
      email_confirm: true,
      user_metadata: { full_name: `FP360 Browser Agent ${fixtureId}` },
    });
    if (!safeUuid(user.id)) throw new Error("invalid");
  } catch {
    throw new Error("fp360_fixture_auth_failed");
  }

  try {
    await dependencies.dataAdmin.createMembership({
      user_id: user.id,
      organization_id: organization.id,
      role: "agent",
      accepted_at: timestamp,
    });
  } catch {
    throw new Error("fp360_fixture_membership_failed");
  }

  try {
    const connectionId = await createConnection(dependencies.database, organization.id, fixtureId);
    const keys = { encryptionKey: randomBytes(32), identifierKey: randomBytes(32) };
    if (keys.encryptionKey.equals(Buffer.from(keys.identifierKey))) throw new Error("invalid");
    const repository = new PostgresFingerprint360Repository(
      dependencies.database,
      IDENTIFIER_KEY_VERSION,
    );
    const results = [];
    for (const input of sampleInputs(
      now(),
      { organizationId: organization.id, connectionId },
      keys,
    )) {
      results.push(await ingestFingerprint360(repository, input));
    }
    if (results.some((result) => result.status !== "processed")) throw new Error("projection");
    await refreshFingerprint360Projections(dependencies.database);
    const pendingCoverage = results.reduce(
      (total, result) => total + (result.coverage?.pending ?? 0),
      0,
    );
    return {
      mode: "applied",
      fixtureId,
      organizationSlug,
      organizationId: organization.id,
      userId: user.id,
      connectionId,
      counts: {
        events: results.length,
        arrivals: plannedCounts.arrivals,
        providerErrors: plannedCounts.providerErrors,
        pendingCoverage,
      },
    };
  } catch {
    // Erros de SQL/extrator podem incluir dados; código não detalha o erro.
    // Estado parcial é deixado com slug sintético para limpeza explícita.
    throw new Error("fp360_fixture_ingress_failed");
  }
}
