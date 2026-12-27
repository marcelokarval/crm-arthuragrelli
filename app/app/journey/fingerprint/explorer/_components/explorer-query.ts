import { FINGERPRINT_360_CATALOG } from "@/lib/agrelli/fingerprint/360/catalog";
import type { ValuePolicy } from "@/lib/agrelli/fingerprint/360/types";
import { fingerprint360Query } from "@/lib/agrelli/fingerprint/360/report";

export type FilterDraft = { field: string; operator: string; value: string };
export type ExplorerField = { id: string; dimension: string; field: string; policy: ValuePolicy };
export const EXPLORER_GROUPS: Record<string, string> = {
  event: "Evento e SDK",
  identity: "Identificação técnica",
  device: "Dispositivo e navegador",
  network: "Rede",
  geo: "Geografia aproximada",
  signal: "Sinais técnicos",
  velocity: "Velocidade: escopo e janela",
  provider_seen: "Relógios do provedor",
  context_claim: "Declarações de contexto",
  identifier_claim: "Referências declaradas",
};
const aliases: Record<string, string> = {
  signals: "signal",
  providerSeen: "provider_seen",
  contextClaims: "context_claim",
  identifierClaims: "identifier_claim",
};
const catalog = new Map<string, ExplorerField>();
for (const f of FINGERPRINT_360_CATALOG) {
  const dimension = aliases[f.group] ?? f.group;
  const id = `${dimension}:${f.field}`;
  catalog.set(id, { id, dimension, field: f.field, policy: f.policy });
  if (f.field.startsWith("v4.")) {
    const field = f.field.replace(/^v4\./, "v6.");
    catalog.set(`${dimension}:${field}`, {
      id: `${dimension}:${field}`,
      dimension,
      field,
      policy: f.policy,
    });
  }
}
catalog.set("provider_seen:last_seen_at", {
  id: "provider_seen:last_seen_at",
  dimension: "provider_seen",
  field: "last_seen_at",
  policy: "clock",
});
for (const field of [
  "cloned_app",
  "emulator",
  "frida",
  "jailbroken",
  "location_spoofing",
  "mitm_attack",
  "root_apps",
])
  catalog.set(`signal:${field}`, {
    id: `signal:${field}`,
    dimension: "signal",
    field,
    policy: "boolean",
  });
export const EXPLORER_FIELDS = [...catalog.values()].sort(
  (a, b) => a.dimension.localeCompare(b.dimension) || a.field.localeCompare(b.field),
);
export const FIELD_LABEL_PARTS: Record<string, string> = {
  bot: "Bot",
  tag: "Contexto declarado",
  page_path: "Caminho de página declarado",
  page_url: "Página declarada",
  referrer: "Origem de referência declarada",
  url: "URL observada protegida",
  client_referrer: "Referência declarada pelo cliente",
  user_agent: "Identificação do navegador protegida",
  browser_full_version: "Versão do navegador",
  browser_major_version: "Versão principal do navegador",
  browser_name: "Navegador",
  device: "Dispositivo",
  os: "Sistema operacional",
  os_version: "Versão do sistema",
  id: "Identificador do evento protegido",
  time: "Horário observado",
  timestamp: "Timestamp observado",
  sdk: "SDK",
  platform: "Plataforma",
  version: "Versão",
  source: "Origem técnica",
  accuracy_radius: "Raio de precisão aproximado",
  city_name: "Cidade protegida",
  continent_code: "Código do continente",
  continent_name: "Continente protegido",
  country_code: "Código do país",
  country_name: "País protegido",
  latitude: "Latitude protegida",
  longitude: "Longitude protegida",
  postal_code: "Código postal protegido",
  "subdivisions[]": "Subdivisão aproximada",
  iso_code: "Código da subdivisão",
  name: "Nome protegido",
  timezone: "Fuso horário",
  cp_event_id: "Identificador de ocorrência CP protegido",
  linked_id: "Referência vinculada protegida",
  confidence: "Confiança",
  score: "Pontuação",
  environment_id: "Ambiente técnico protegido",
  replayed: "Sinal de replay",
  visitor_found: "Identificador encontrado anteriormente",
  visitor_id: "Identificador técnico protegido",
  ip_address: "Endereço de rede protegido",
  address: "Endereço de rede protegido",
  asn: "Número ASN",
  asn_name: "Organização ASN protegida",
  asn_network: "Rede ASN protegida",
  asn_type: "Tipo de rede",
  datacenter_name: "Datacenter protegido",
  datacenter_result: "Indício de datacenter",
  first_seen_at: "Primeira observação do provedor",
  last_seen_at: "Última observação do provedor",
  global: "Escopo global",
  subscription: "Escopo da assinatura",
  cloned_app: "Aplicativo clonado",
  developer_tools: "Ferramentas de desenvolvimento",
  emulator: "Emulador",
  factory_reset: "Restauração de fábrica",
  frida: "Instrumentação Frida",
  high_activity_device: "Atividade técnica elevada",
  incognito: "Modo privado",
  ip_blocklist: "Lista técnica de bloqueio",
  attack_source: "Sinal de origem de ataque",
  email_spam: "Sinal de spam de e-mail",
  jailbroken: "Jailbreak",
  location_spoofing: "Indício de geografia adulterada",
  mitm_attack: "Indício de interceptação",
  privacy_settings: "Configurações de privacidade",
  proximity: "Proximidade técnica",
  proxy: "Proxy",
  ml_score: "Pontuação técnica do modelo",
  proxy_type: "Tipo de proxy",
  rare_device: "Dispositivo raro",
  percentile_bucket: "Faixa de percentil",
  root_apps: "Aplicativos com root",
  suspect_score: "Pontuação técnica de suspeita",
  tampering: "Indício de adulteração",
  anomaly_score: "Pontuação de anomalia",
  anti_detect_browser: "Navegador com ocultação técnica",
  tor: "Rede Tor",
  virtual_machine: "Máquina virtual",
  vpn: "VPN",
  methods: "Método observado",
  auxiliary_mobile: "Método móvel auxiliar",
  ml_prediction: "Predição técnica do modelo",
  os_mismatch: "Divergência de sistema",
  public_vpn: "VPN pública",
  relay: "Relay",
  timezone_mismatch: "Divergência de fuso",
  origin_country: "País de origem técnica",
  origin_timezone: "Fuso de origem técnica",
  distinct_country: "Países distintos",
  distinct_ip: "Referências IP distintas",
  distinct_ip_by_linked_id: "Referências IP distintas por vínculo",
  distinct_linked_id: "Vínculos técnicos distintos",
  distinct_visitor_id_by_linked_id: "Identificadores técnicos distintos por vínculo",
  events: "Eventos do identificador",
  ip_events: "Eventos por IP",
  "1_hour": "Janela de 1 hora",
  "24_hours": "Janela de 24 horas",
  "5_minutes": "Janela de 5 minutos",
};
export function explorerFieldLabel(field: string, translate: (text: string) => string) {
  return field
    .split(".")
    .map((part) =>
      part === "v4" ? "IPv4" : part === "v6" ? "IPv6" : translate(FIELD_LABEL_PARTS[part] ?? part),
    )
    .join(" / ");
}
export const MAX_EXPLORER_FILTERS = 10;
export const numericField = (field?: ExplorerField) =>
  ["number", "nonnegative", "nonnegative_integer", "probability"].includes(field?.policy ?? "");
export const referenceField = (field?: ExplorerField) =>
  ["restricted", "reference"].includes(field?.policy ?? "");
export const filterParam = (part: "field" | "operator" | "value", index: number) =>
  `filter_${part}${index ? `_${index}` : ""}`;

/** Parâmetros legados do primeiro filtro são preservados; filtros adicionais compõem AND. */
export function explorerQueryParams(
  params: Record<string, string | string[] | undefined>,
  defaults: { from: string; to: string },
) {
  const scalarParams: Record<string, string> = {};
  const base = new Set(["grain", "from", "to", "time_basis", "limit", "offset"]);
  let malformed = false;
  for (const [key, value] of Object.entries(params)) {
    if (
      Array.isArray(value) ||
      (!base.has(key) && !/^filter_(field|operator|value)(_[1-9])?$/.test(key))
    )
      malformed = true;
    else if (value !== undefined) scalarParams[key] = value;
  }
  const drafts: FilterDraft[] = [];
  const filters: {
    dimension: string;
    field: string;
    operator: string;
    value?: string | number | boolean;
  }[] = [];
  for (let i = 0; i < MAX_EXPLORER_FILTERS; i++) {
    const field = scalarParams[filterParam("field", i)] ?? "";
    const operator = scalarParams[filterParam("operator", i)] || "eq";
    const text = scalarParams[filterParam("value", i)] ?? "";
    if (i === 0 || field || text) drafts.push({ field, operator, value: text });
    if (!field) {
      if (text) malformed = true;
      continue;
    }
    const selected = catalog.get(field);
    if (!selected) {
      malformed = true;
      continue;
    }
    let value: string | number | boolean = text;
    if (operator !== "state" && operator !== "exists") {
      if (selected.policy === "boolean") {
        if (!["true", "false"].includes(text)) malformed = true;
        value = text === "true";
      } else if (numericField(selected)) {
        if (!text.trim()) malformed = true;
        value = Number(text);
      } else if (selected.policy === "clock" && /^\d+$/.test(text)) value = Number(text);
      else if (referenceField(selected) && !/^[a-f0-9]{64}$/.test(text)) malformed = true;
    }
    filters.push({
      dimension: selected.dimension,
      field: selected.field,
      operator,
      ...(operator === "exists" ? {} : { value }),
    });
  }
  const query = fingerprint360Query.safeParse(
    malformed
      ? null
      : {
          grain: scalarParams.grain || "fingerprint_event",
          from: scalarParams.from || defaults.from,
          to: scalarParams.to || defaults.to,
          time_basis: scalarParams.time_basis || "received",
          limit: Number(scalarParams.limit || 25),
          offset: Number(scalarParams.offset || 0),
          filters,
        },
  );
  return { query, scalarParams, drafts };
}

export const EXPLORER_CHOICES: Record<string, readonly string[]> = {
  device: ["iphone", "ipad", "android", "desktop"],
  os: ["ios", "android", "windows", "mac os x", "macos", "linux", "chrome os"],
  browser: [
    "facebook",
    "instagram",
    "chrome",
    "safari",
    "mobile safari",
    "firefox",
    "edge",
    "samsung internet",
    "tiktok",
    "opera",
  ],
  sdk_platform: ["js", "web", "ios", "android"],
  source: ["device", "edge"],
  asn_type: ["hosting", "isp", "residential", "business", "education", "government"],
  bot: ["not_detected", "good", "bad"],
  confidence: ["low", "medium", "high"],
  proxy_type: ["residential", "data_center", "datacenter", "public", "private"],
  percentile_bucket: ["<1", "1-5", "5-10", "10-50", "50-90", "90-95", "95-99", ">99"],
};
