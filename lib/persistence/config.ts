import { z } from "zod";
import { DataServiceError } from "./contracts/errors";

// Recebe apenas a projeção da configuração do serviço, nunca process.env inteiro.
const configSchema = z.strictObject({
  engine: z.literal("pglite"),
  dataDir: z.string().refine((dir) =>
    dir.startsWith("/") && !dir.includes("\0") &&
    dir.slice(1).split("/").every((s) => s.trim() === s && s !== "" && s !== "." && s !== "..")),
});

export function parseDataConfig(raw: unknown) {
  const parsed = configSchema.safeParse(raw);
  if (!parsed.success) throw new DataServiceError("invalid_config");
  return parsed.data;
}

const identifier = z.string().min(1).refine((s) => s === s.trim());
export const identitySchema = z.strictObject({
  databaseId: identifier,
  schemaVersion: z.number().int().positive(),
  capabilities: z.array(identifier),
});
