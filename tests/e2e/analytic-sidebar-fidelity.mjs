import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { homedir } from "node:os";
import { isAbsolute } from "node:path";

// Apenas a vitrine sintética já existente. Não carrega config/setup E2E,
// ambiente do CRM, credenciais, seeds ou conexão direta ao CDP.
assert.ok(process.env.AGENT_BROWSER_CDP, "Requer o navegador atribuído pelo Factory");
assert.ok(process.env.AGENT_BROWSER_SESSION, "Requer a sessão de navegador atribuída");
const executable = process.env.AGENT_BROWSER_EXECUTABLE ?? `${homedir()}/.factory/bin/agent-browser`;
const screenshotPath = process.argv[2];
const expectedTheme = process.env.EXPECTED_ANALYTIC_THEME;
assert.ok(!expectedTheme || ["light", "dark"].includes(expectedTheme));
if (screenshotPath) assert.ok(isAbsolute(screenshotPath), "Screenshot requer caminho absoluto");
function browser(...args) {
  const output = spawnSync(executable, [
    "--cdp", process.env.AGENT_BROWSER_CDP, "--json", ...args,
  ], { encoding: "utf8", timeout: 30_000 });
  assert.equal(output.error, undefined, "Não foi possível executar o driver atribuído");
  const response = JSON.parse(output.stdout);
  assert.equal(response.success, true, response.error ?? "Falha de navegador");
  return response.data;
}

browser("open", "http://127.0.0.1:3020/design-agrelli");
browser("wait", "#template [data-ui=analytic-shell-frame]");
browser("wait", "--load", "networkidle");
if (expectedTheme) {
  browser("wait", "--fn", `document.querySelector(".review-studio")?.dataset.theme===${JSON.stringify(expectedTheme)}&&document.documentElement.dataset.theme===${JSON.stringify(expectedTheme)}`);
}
const viewport = browser("eval", "({width: innerWidth, height: innerHeight, visibility: document.visibilityState})").result;
assert.ok(viewport.width > 0 && viewport.height > 0, "A aba precisa estar visível");
assert.equal(viewport.visibility, "visible", "Mostre a aba atribuída no Factory antes de executar");
const mobile = viewport.width < 1024;
const scope = mobile
  ? '[data-ui="analytic-navigation-drawer"]'
  : '#template [data-ui="shell-sidebar"]';
if (mobile) {
  browser("focus", '#template [aria-label="Abrir navegação do exemplo"]');
  browser("press", "Enter");
} else {
  browser("scrollintoview", '#template [data-ui="analytic-shell-frame"]');
}
browser("wait", `${scope} [data-ui=analytic-unified-navigation]`);
const observed = browser("eval", `(() => {
  const root = document.querySelector(${JSON.stringify(scope)});
  const navigation = root.querySelector('[data-ui="analytic-unified-navigation"]');
  const module = navigation.querySelector('[data-ui="analytic-sidebar-module"][data-active="true"]');
  const row = module.querySelector('[data-ui="analytic-sidebar-module-row"]');
  const selected = module.querySelector('[data-ui="analytic-local-link"][aria-current="page"]');
  const destinations = module.querySelector('[data-ui="analytic-module-destinations"]');
  const footer = root.querySelector('[data-ui="analytic-drawer-footer"]');
  const scroll = root.querySelector('[data-ui="analytic-drawer-navigation"]');
  return {
    theme: root.closest("[data-theme]")?.getAttribute("data-theme"),
    width: root.getBoundingClientRect().width,
    current: navigation.querySelectorAll('[aria-current="page"]').length,
    parentBackground: getComputedStyle(row).backgroundColor,
    selectedBackground: getComputedStyle(selected).backgroundColor,
    selectedMarker: getComputedStyle(selected).borderInlineStartWidth,
    selectedVisible: selected.getClientRects().length > 0,
    treeGuide: getComputedStyle(destinations).borderInlineStartWidth,
    repeatedHeading: [...module.querySelectorAll("h3")].some(h => h.textContent === "Atendimento"),
    touchHeights: [...navigation.querySelectorAll('a, button')].filter(e => e.getClientRects().length).map(e => e.getBoundingClientRect().height),
    organizationHeight: root.querySelector('[aria-label="Organizações"]')?.getBoundingClientRect().height,
    footerBottom: footer?.getBoundingClientRect().bottom ?? null,
    drawerBottom: root.getBoundingClientRect().bottom,
    scrollOverflow: scroll ? getComputedStyle(scroll).overflowY : null
  };
})()`).result;
const failures = [];
function check(name, assertion) {
  try { assertion(); } catch (error) { failures.push(`${name}: ${error.message}`); }
}
if (expectedTheme) check("tema solicitado aplicado", () => assert.equal(observed.theme, expectedTheme));
check("uma página atual", () => assert.equal(observed.current, 1));
check("contexto do módulo sem segunda seleção", () => assert.equal(observed.parentBackground, "rgba(0, 0, 0, 0)"));
check("destino selecionado visível", () => assert.notEqual(observed.selectedBackground, "rgba(0, 0, 0, 0)"));
check("página atual não está oculta", () => assert.equal(observed.selectedVisible, true));
check("marcador lateral da referência", () => assert.equal(observed.selectedMarker, "2px"));
check("hierarquia sem árvore decorativa", () => assert.equal(observed.treeGuide, "0px"));
check("sem título repetido", () => assert.equal(observed.repeatedHeading, false));
if (screenshotPath && failures.length === 0) {
  browser("mouse", "move", String(viewport.width - 40), "160");
  browser("screenshot", screenshotPath);
}
if (mobile) {
  check("drawer de 320px", () => assert.equal(observed.width, Math.min(320, viewport.width - 32)));
  check("alvos de toque", () => assert.ok(observed.touchHeights.every(height => height >= 44)));
  check("seletor de organização de toque", () => assert.ok(observed.organizationHeight >= 44));
  check("rodapé fora da rolagem", () => assert.ok(observed.footerBottom !== null && observed.footerBottom <= observed.drawerBottom));
  check("rolagem independente", () => assert.equal(observed.scrollOverflow, "auto"));
  browser("focus", `${scope} button[aria-label="Administração"]`);
  browser("press", "Enter");
  observed.longMenu = browser("eval", `(() => {
    const root = document.querySelector(${JSON.stringify(scope)});
    const scroll = root.querySelector('[data-ui="analytic-drawer-navigation"]');
    scroll.scrollTop = scroll.scrollHeight;
    return {
      scrollHeight: scroll.scrollHeight,
      clientHeight: scroll.clientHeight,
      scrolled: scroll.scrollTop > 0,
      footerBottom: root.querySelector('[data-ui="analytic-drawer-footer"]').getBoundingClientRect().bottom
    };
  })()`).result;
  check("catálogo longo rolável", () => assert.ok(observed.longMenu.scrolled));
  check("rodapé fixo com catálogo longo", () => assert.equal(observed.longMenu.footerBottom, observed.footerBottom));
  browser("focus", `${scope} button[aria-label="Atendimento"]`);
  browser("press", "Enter");
  browser("press", "Escape");
  check("Escape devolve foco", () => assert.equal(
    browser("eval", 'document.activeElement?.getAttribute("aria-label")').result,
    "Abrir navegação do exemplo",
  ));
} else {
  check("sidebar de 248px", () => assert.equal(observed.width, 248));
  browser("fill", '#template input[aria-label="Rascunho de demonstração do template"]', "Rascunho sintético preservado");
  browser("focus", '#template [data-ui="shell-footer"] button[aria-label="Recolher sidebar"]');
  browser("press", "Enter");
  browser("wait", '#template [data-ui="analytic-shell-frame"][data-collapsed=true]');
  observed.rail = browser("eval", `({
    width: document.querySelector('#template [data-ui="shell-sidebar"]').getBoundingClientRect().width,
    draft: document.querySelector('#template input').value === "Rascunho sintético preservado"
  })`).result;
  check("trilho64", () => assert.equal(observed.rail.width, 64));
  check("rascunho preservado", () => assert.equal(observed.rail.draft, true));
  browser("focus", '#template [data-ui="analytic-rail-module"][aria-label="Atendimento"]');
  browser("press", "Enter");
  browser("wait", '[data-ui="analytic-module-popover"]');
  observed.rail.current = browser("eval", 'document.querySelector("[data-ui=analytic-module-popover]").querySelectorAll("[aria-current=page]").length').result;
  check("seleção única no trilho", () => assert.equal(observed.rail.current, 1));
  browser("press", "Escape");
  check("Escape devolve foco no trilho", () => assert.equal(
    browser("eval", 'document.activeElement?.matches(\'#template [data-ui="analytic-rail-module"][aria-label="Atendimento"]\')').result, true,
  ));
  browser("focus", '#template [data-ui="shell-footer"] button[aria-label="Expandir sidebar"]');
  browser("press", "Enter");
  browser("wait", '#template [data-ui="analytic-shell-frame"][data-collapsed=false]');
}
console.info(JSON.stringify({ viewport, observed, failures }, null, 2));
assert.equal(failures.length, 0, failures.join("\n"));
