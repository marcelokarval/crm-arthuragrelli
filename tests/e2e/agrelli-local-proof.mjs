/** Prova local isolada; não usa playwright.config nem persiste credenciais/sessão. */
import { execFileSync } from "node:child_process";
import { randomUUID, randomBytes } from "node:crypto";
import { mkdirSync, writeFileSync } from "node:fs";
import { chromium } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";

const APP = "http://localhost:3020";
const API = "http://127.0.0.1:54321";
const TENANT = "3388ae94-50bd-4aaa-b17d-87d4b52d9fbf";
const OUT = "evidence/agrelli-local-browser";
const report = { tenant: TENANT, mode: process.argv.includes("--run") ? "proof" : "preflight", checks: {}, blockedRequests: 0, blockedSockets: 0, consoleErrors: 0, pageErrors: 0, failedLocalResponses: [], cleanup: {} };
let admin, userId, browser, stage = "local-status";
const check = (condition, name) => { if (!condition) throw new Error(name); report.checks[name] = true; };
try {
  // stdout/stderr do CLI nunca atravessam a fronteira de evidência.
  const status = JSON.parse(execFileSync("pnpm", ["dlx", "supabase@2.117.0", "status", "--output", "json"], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], timeout: 120000 }));
  check(new URL(status.API_URL).origin === API, "local_api_identity");
  check(typeof status.SERVICE_ROLE_KEY === "string" && status.SERVICE_ROLE_KEY.length > 20, "local_admin_key_available");
  admin = createClient(API, status.SERVICE_ROLE_KEY, { auth: { persistSession: false, autoRefreshToken: false } });
  stage = "preflight";
  const health = await fetch(`${API}/auth/v1/health`, { signal: AbortSignal.timeout(15000) });
  check(health.ok, "gotrue_healthy");
  const login = await fetch(`${APP}/login`, { redirect: "manual", signal: AbortSignal.timeout(60000) });
  check(login.status === 200, "login_available");
  const tenant = await admin.from("organizations").select("id").eq("id", TENANT).single();
  check(!tenant.error && tenant.data?.id === TENANT, "target_tenant_exists");
  browser = await chromium.launch({ headless: true });
  check(Boolean(browser), "chromium_available");
  if (report.mode === "proof") {
    check(process.env.AG_PROOF_READY === "yes", "root_readiness");
    const path = process.env.AG_PROOF_PATH;
    const selector = process.env.AG_PROOF_SELECTOR;
    check(typeof path === "string" && (path.startsWith("/app/journey") || path.startsWith("/app/agrelli/")) && !path.includes("?"), "journey_path_scoped");
    check(typeof selector === "string" && selector.length > 0, "journey_selector_explicit");
    const email = `agx-proof-${randomUUID()}@invariant.test`;
    const password = `Qa!${randomBytes(32).toString("base64url")}`;
    stage = "provision-owned-viewer";
    const created = await admin.auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { full_name: "QA Viewer" } });
    userId = created.data?.user?.id;
    check(!created.error && Boolean(userId), "owned_user_created");
    report.ownedUserId = userId;
    const member = await admin.from("user_organizations").insert({ user_id: userId, organization_id: TENANT, role: "viewer", accepted_at: new Date().toISOString() });
    check(!member.error, "viewer_membership_created");
    const readback = await admin.from("user_organizations").select("organization_id,role").eq("user_id", userId);
    check(!readback.error && readback.data.length === 1 && readback.data[0].organization_id === TENANT && readback.data[0].role === "viewer", "single_tenant_viewer_readback");
    const context = await browser.newContext({ serviceWorkers: "block", viewport: { width: 1440, height: 1000 } });
    const allowed = new Set([APP, API]);
    await context.route("**/*", route => {
      if (allowed.has(new URL(route.request().url()).origin)) return route.continue();
      report.blockedRequests++; return route.abort("blockedbyclient");
    });
    await context.routeWebSocket("**/*", socket => {
      const url = new URL(socket.url());
      const origin = `${url.protocol === "wss:" ? "https:" : "http:"}//${url.host}`;
      if (allowed.has(origin)) socket.connectToServer();
      else { report.blockedSockets++; socket.close(); }
    });
    const page = await context.newPage();
    report.consoleCategories = {};
    page.on("console", msg => { if (msg.type() === "error") { report.consoleErrors++; const text = msg.text(); const category = /WebSocket|hmr/i.test(text) ? "hmr_websocket" : /Content Security Policy/i.test(text) ? "csp" : /hydration/i.test(text) ? "hydration" : "other"; report.consoleCategories[category] = (report.consoleCategories[category] ?? 0) + 1; } });
    page.on("pageerror", () => report.pageErrors++);
    page.on("response", response => { const url = new URL(response.url()); if (allowed.has(url.origin) && response.status() >= 400) report.failedLocalResponses.push({ status: response.status(), pathname: url.pathname.replace(/[0-9a-f]{8}-[0-9a-f-]{27,}/gi, ":id") }); });
    stage = "ui-login";
    await page.goto(`${APP}/login`);
    await page.locator("#email").fill(email);
    await page.locator("#password").fill(password);
    const action = page.waitForResponse(r => r.request().method() === "POST" && new URL(r.url()).pathname === "/login", { timeout: 30000 });
    await page.getByRole("button", { name: /entrar/i }).click();
    const response = await action;
    report.loginAction = { status: response.status(), originMatches: response.request().headers().origin === APP };
    process.stdout.write(JSON.stringify({ checkpoint: "login-action", ...report.loginAction }) + "\n");
    try { await page.waitForURL(url => url.origin === APP && url.pathname.startsWith("/app/"), { timeout: 30000 }); } catch {
      const text = await page.locator("body").innerText();
      report.loginErrorCategory = /credenciais|senha incorreta|inválid/i.test(text) ? "invalid_credentials" : /tentativas|aguarde|limite/i.test(text) ? "rate_limit" : /verificação|duas etapas/i.test(text) ? "mfa" : "unknown";
      throw new Error("login-no-redirect");
    }
    check(true, "authenticated_ui_login");
    stage = "journey";
    await page.locator(`nav a[href="${path}"]`).first().click();
    await page.waitForURL(`${APP}${path}`, { timeout: 60000 });
    report.checks.sidebar_click_navigation = true;
    const journey = page.locator(selector);
    await journey.waitFor({ state: "visible", timeout: 60000 });
    check(page.url().startsWith(`${APP}${path}`), "authenticated_journey_loaded");
    check(await page.locator(`nav a[href="${path}"]`).count() > 0, "journey_navigation_entry");
    // Nunca fotografa a conta/sidebar nem captura texto bruto na evidência.
    const content = await journey.innerText();
    check(!/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i.test(content), "journey_no_email");
    check(!await journey.locator("nav, aside, input[type=password]").count(), "journey_excludes_account_controls");
    mkdirSync(OUT, { recursive: true });
    const shotStyle = "body > nextjs-portal { visibility:hidden !important }";
    if (process.env.AG_PROOF_POPULATED === "yes") {
      await page.locator(".react-flow__node").nth(3).waitFor({ state: "visible", timeout: 60000 });
      report.graphNodes = await journey.locator(".react-flow__node").count();
      report.graphEdges = await journey.locator(".react-flow__edge").count();
      report.timelineRows = await journey.locator("tbody tr").count();
      report.metrics = await journey.locator("dl dd").allTextContents();
      check(JSON.stringify(report.metrics) === JSON.stringify(["100", "91", "4", "0"]), "metrics_100_91_4_0");
      check(report.graphNodes === 4 && report.graphEdges >= 1 && report.timelineRows === 100, "graph_and_timeline_counts");
      await journey.locator("header").scrollIntoViewIfNeeded();
      const bounds = await journey.boundingBox();
      check(Boolean(bounds), "journey_bounds");
      await page.screenshot({ path: `${OUT}/journey-populated-desktop.png`, clip: { x: bounds.x, y: Math.max(64, bounds.y), width: bounds.width, height: Math.min(850, 1000 - Math.max(64, bounds.y)) }, style: shotStyle });
    } else {
      await journey.screenshot({ path: `${OUT}/journey-desktop.png`, style: shotStyle });
    }
    if (process.env.AG_PROOF_WAIT === "yes") {
      process.stdout.write(JSON.stringify({ checkpoint: "authenticated-empty-captured", ownedUserId: userId, readySignal: `${OUT}/populated-ready.signal` }) + "\n");
      const { watch, existsSync } = await import("node:fs");
      await new Promise((resolve, reject) => {
        const timer = setTimeout(() => { watcher.close(); reject(new Error("readiness-timeout")); }, 600000);
        const watcher = watch(OUT, () => { if (existsSync(`${OUT}/populated-ready.signal`)) { clearTimeout(timer); watcher.close(); resolve(); } });
        if (existsSync(`${OUT}/populated-ready.signal`)) { clearTimeout(timer); watcher.close(); resolve(); }
      });
      await page.reload({ timeout: 90000 });
      await page.getByRole("heading", { name: "Linha do tempo de observações" }).waitFor({ timeout: 60000 });
      report.checks.populated_timeline = true;
      report.timelineRows = await journey.locator("tbody tr").count();
      check(report.timelineRows > 0, "persisted_rows_visible");
      check(!/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i.test(await journey.innerText()), "populated_no_email");
      await journey.screenshot({ path: `${OUT}/journey-populated-desktop.png` });
    }
    check(report.pageErrors === 0, "no_page_errors");
    await context.close();
  }
  report.outcome = "passed";
} catch {
  report.outcome = "failed";
  report.failedStage = stage;
  process.exitCode = 1;
} finally {
  if (browser) await browser.close().catch(() => { report.browserCloseFailed = true; });
  if (userId && admin) {
    const removed = await admin.from("user_organizations").delete().eq("user_id", userId).eq("organization_id", TENANT);
    const remaining = await admin.from("user_organizations").select("user_id", { count: "exact", head: true }).eq("user_id", userId);
    report.cleanup.membershipRemoved = !removed.error && !remaining.error && remaining.count === 0;
    const deleted = await admin.auth.admin.deleteUser(userId);
    const absent = await admin.auth.admin.getUserById(userId);
    report.cleanup.userRemoved = !deleted.error && !absent.data?.user && absent.error?.status === 404;
    if (!report.cleanup.membershipRemoved || !report.cleanup.userRemoved) { report.outcome = "cleanup-failed"; process.exitCode = 1; }
  }
  mkdirSync(OUT, { recursive: true });
  writeFileSync(`${OUT}/${report.mode}.json`, JSON.stringify(report, null, 2) + "\n");
  process.stdout.write(JSON.stringify(report) + "\n");
}
