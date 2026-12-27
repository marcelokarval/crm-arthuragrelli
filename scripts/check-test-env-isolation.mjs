/** Verifica a resolução Vite sem permitir acesso aos arquivos .env locais.
 * Executar antes de Vitest, com TEST_LOAD_LOCAL_ENV=false. Não é um sandbox
 * genérico: prova a fronteira do loader destas duas configurações conhecidas.
 */
import fs from "node:fs";
import fsp from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { syncBuiltinESMExports } from "node:module";

if (process.env.TEST_LOAD_LOCAL_ENV !== "false") {
  throw new Error("explicit_no_local_environment_required");
}
let attempts = 0;
function protectedPath(value) {
  const name = value instanceof URL ? fileURLToPath(value)
    : Buffer.isBuffer(value) ? value.toString() : value;
  return typeof name === "string" && path.basename(name).startsWith(".env");
}
for (const [object, methods] of [
  [fs, ["readFileSync", "readFile", "openSync", "open", "statSync", "stat", "existsSync"]],
  [fsp, ["readFile", "open", "stat"]],
]) {
  for (const method of methods) {
    const original = object[method].bind(object);
    object[method] = function (name, ...args) {
      if (protectedPath(name)) {
        attempts++;
        throw new Error("protected_environment_access_blocked");
      }
      return original(name, ...args);
    };
  }
}
syncBuiltinESMExports();
// Contraprova sem arquivo: a leitura deve ser recusada antes de alcançar fs.
try {
  fs.readFileSync("/__synthetic_probe__/.env");
} catch (error) {
  if (error.message !== "protected_environment_access_blocked") throw error;
}
if (attempts !== 1) throw new Error("environment_guard_not_exercised");
attempts = 0;

const { resolveConfig } = await import("vite");
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
for (const filename of ["vitest.config.ts", "vitest.db.config.ts"]) {
  const config = await resolveConfig({ configFile: path.join(root, filename), root }, "serve", "test");
  if (config.envDir !== false || attempts !== 0) throw new Error("environment_boundary_failed");
  process.stdout.write(JSON.stringify({ config: filename, envDir: false, protected_file_attempts: attempts }) + "\n");
}
