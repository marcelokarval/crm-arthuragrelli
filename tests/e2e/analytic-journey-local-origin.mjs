import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { homedir } from "node:os";
import { isAbsolute } from "node:path";

// Leituras na sessão já autorizada. Sem env/setup E2E, seeds ou login.
assert.ok(process.env.AGENT_BROWSER_CDP, "Requer o navegador atribuído pelo Factory");
assert.ok(process.env.AGENT_BROWSER_SESSION, "Requer a sessão atribuída pelo Factory");
const executable = process.env.AGENT_BROWSER_EXECUTABLE ?? `${homedir()}/.factory/bin/agent-browser`;
const screenshotPath = process.argv[2];
if (screenshotPath) assert.ok(isAbsolute(screenshotPath), "Captura requer caminho absoluto");
function browser(...args) {
  const output = spawnSync(executable, ["--cdp", process.env.AGENT_BROWSER_CDP, "--json", ...args], {
    encoding: "utf8", timeout: 30_000,
  });
  assert.equal(output.error, undefined, "Driver indisponível");
  const response = JSON.parse(output.stdout);
  assert.equal(response.success, true, response.error ?? "Falha de navegador");
  assert.equal(output.status, 0, "Falha no driver do navegador");
  return response.data;
}

browser("open", "http://127.0.0.1:3020/app/journey");
browser("wait", "--load", "networkidle");
const observed = browser("eval", `(async () => {
  if (location.origin !== "http://127.0.0.1:3020" || location.pathname !== "/app/journey")
    throw Error("Abra a Jornada autorizada antes de executar");
  const result = {};
  for (const [name, path, input] of [
    ["capabilities", "/api/v1/acquisition/journey/saved-views", {operation:"capabilities"}],
    ["catalog", "/api/v1/acquisition/journey/analytics", {operation:"list_configurations",request:{limit:1,after:null}}]
  ]) {
    const response = await fetch(path, {
      method:"POST", credentials:"same-origin", cache:"no-store", redirect:"error",
      headers:{"Content-Type":"application/json"}, body:JSON.stringify(input)
    });
    const body = await response.json();
    result[name] = {
      status:response.status, hasData:!!body.data,
      items:name === "catalog" && Array.isArray(body.data?.items) ? body.data.items.length : undefined,
      valid:name === "catalog" ? Array.isArray(body.data?.items) : body.data?.operation === "capabilities"
    };
  }
  const page = document.querySelector("[data-journey=page]");
  const selector = page?.querySelector('section[aria-label="Escolher funil analítico"]');
  return {...result, visible:document.visibilityState === "visible", viewport:{width:innerWidth,height:innerHeight},
    emptyCatalogVisible:!!selector?.innerText.includes("Nenhuma configuração analítica disponível nesta página do catálogo."),
    selectorVisible:!!page?.querySelector('section[aria-label="Escolher funil analítico"]')?.getClientRects().length,
    denied:[...page.querySelectorAll("[role=alert]")].some(e => e.textContent.includes("Sem acesso a esta análise"))
  };
})()`).result;

assert.equal(observed.capabilities.status, 200, "Capacidades pessoais devem aceitar a origem local autorizada");
assert.equal(observed.capabilities.valid, true, "Envelope de capacidades inválido");
assert.equal(observed.catalog.status, 200, "Catálogo deve permanecer autorizado");
assert.equal(observed.catalog.valid, true, "Envelope de catálogo inválido");
assert.equal(observed.visible, true, "A aba precisa estar visível");
assert.equal(observed.denied, false, "Workspace não deve fechar por divergência da origem local");
assert.equal(observed.selectorVisible, true, "Escolha do funil deve aparecer no dashboard real");
if (screenshotPath) {
  assert.equal(observed.catalog.items, 0, "Captura limitada ao catálogo vazio, sem labels reais");
  assert.equal(observed.emptyCatalogVisible, true, "Captura requer estado vazio confirmado");
  browser("screenshot", 'section[aria-label="Escolher funil analítico"]', screenshotPath);
}
process.stdout.write(JSON.stringify(observed) + "\n");
