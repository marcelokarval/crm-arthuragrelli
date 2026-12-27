import { savedViewM3ClaimMaterialSchema } from "./m3-attempt-contract";

/** Fronteira de transporte UTF-8/Postgres. Não normaliza o material nem muda o
 * fingerprint M3 aceito. O adapter futuro deve chamar antes de enviar ao PG. */
export function isPostgresUnicodeText(value: string): boolean {
  for (let index = 0; index < value.length; index++) {
    const unit = value.charCodeAt(index);
    if (unit === 0) return false;
    if (unit >= 0xd800 && unit <= 0xdbff) {
      const next = value.charCodeAt(++index);
      if (!(next >= 0xdc00 && next <= 0xdfff)) return false;
    } else if (unit >= 0xdc00 && unit <= 0xdfff) return false;
  }
  return true;
}

export const savedViewM3PostgresClaimSchema = savedViewM3ClaimMaterialSchema.refine(
  value => isPostgresUnicodeText(value.protected_question),
  "unsupported_postgres_text",
);

/** JSON estrito já parseado, antes de UTF-8/PG. Preserva bytes e recusa ciclos,
 * valores não JSON e strings inválidas em qualquer nível, incluindo chaves. */
export function isPostgresJson(value: unknown, seen = new Set<object>()): boolean {
  if (typeof value === "string") return isPostgresUnicodeText(value);
  if (value === null || typeof value === "boolean") return true;
  if (typeof value === "number") return Number.isFinite(value);
  if (typeof value !== "object" || seen.has(value)) return false;
  if (!Array.isArray(value) && Object.getPrototypeOf(value) !== Object.prototype && Object.getPrototypeOf(value) !== null) return false;
  seen.add(value);
  const valid = Object.entries(value).every(([key, item]) => isPostgresUnicodeText(key) && isPostgresJson(item, seen));
  seen.delete(value);
  return valid;
}
export function assertPostgresJson(value: unknown): void {
  if (!isPostgresJson(value)) throw new Error("invalid_query");
}
