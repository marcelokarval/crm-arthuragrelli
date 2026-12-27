import { execFileSync } from "node:child_process";
import { randomUUID, randomBytes } from "node:crypto";
import { mkdirSync } from "node:fs";
import { chromium } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";

const APP = "http://localhost:3020";
const API = "http://127.0.0.1:54321";
const TENANT = "3388ae94-50bd-4aaa-b17d-87d4b52d9fbf";
const OUT = "evidence/mockups";

let admin, userId, browser;
try {
  const status = JSON.parse(execFileSync("pnpm", ["dlx", "supabase@2.117.0", "status", "--output", "json"], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], timeout: 120000 }));
  admin = createClient(API, status.SERVICE_ROLE_KEY, { auth: { persistSession: false, autoRefreshToken: false } });

  const email = `v4-proof-${randomUUID()}@invariant.test`;
  const password = `V4!${randomBytes(32).toString("base64url")}`;

  const created = await admin.auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { full_name: "Cockpit V4 Tester" } });
  userId = created.data?.user?.id;
  if (!userId) throw new Error("could not create test user");

  await admin.from("user_organizations").insert({ user_id: userId, organization_id: TENANT, role: "viewer", accepted_at: new Date().toISOString() });

  browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
  const page = await context.newPage();

  // Login
  await page.goto(`${APP}/login`);
  await page.locator("#email").fill(email);
  await page.locator("#password").fill(password);
  await page.getByRole("button", { name: /entrar/i }).click();

  await page.waitForURL(url => url.pathname.startsWith("/app/"), { timeout: 30000 });
  console.log("Logged in successfully, current url:", page.url());

  // Click sidebar link for Jornada
  const navLink = page.locator('nav a[href="/app/journey"]').first();
  await navLink.waitFor({ state: "visible", timeout: 15000 });
  await navLink.click();

  await page.waitForURL(`${APP}/app/journey`, { timeout: 30000 });
  console.log("Navigated to /app/journey via sidebar click!");

  // Wait for content
  await page.waitForSelector("h1", { timeout: 15000 });
  const h1Text = await page.locator("h1").innerText();
  console.log("Page H1:", h1Text);

  // Check top KPI cards
  const kpiCards = await page.locator("header + div, div.grid-cols-2 > div").allInnerTexts();
  console.log("KPI count:", kpiCards.length);

  // Check table rows
  const tableRows = await page.locator("tbody tr").count();
  console.log("Radar Table rows:", tableRows);

  // Take screenshot
  mkdirSync(OUT, { recursive: true });
  const shotPath = `${OUT}/cockpit-v4-live-authenticated.png`;
  await page.screenshot({ path: shotPath, fullPage: false });
  console.log("Live screenshot saved to:", shotPath);

  // Cleanup
  await browser.close();
  browser = null;

  await admin.from("user_organizations").delete().eq("user_id", userId);
  await admin.auth.admin.deleteUser(userId);
  console.log("Test user cleaned up successfully:", userId);

  process.stdout.write(JSON.stringify({ status: "passed", h1: h1Text, rows: tableRows, screenshot: shotPath }) + "\n");
} catch (err) {
  console.error("Proof failed:", err);
  if (browser) await browser.close();
  if (userId) {
    await admin.from("user_organizations").delete().eq("user_id", userId).catch(() => {});
    await admin.auth.admin.deleteUser(userId).catch(() => {});
  }
  process.exit(1);
}
