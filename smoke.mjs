import { chromium } from "playwright";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdtempSync, cpSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import assert from "node:assert/strict";
const cwd = mkdtempSync(join(tmpdir(), "riq-smoke-"));
cpSync("public", join(cwd, "public"), { recursive: true });
const server = spawn(process.execPath, [resolve("src/server.ts")], {
  cwd,
  env: { ...process.env, PORT: "4187", HINDSIGHT_URL: "" },
});
const url = "http://127.0.0.1:4187";
let b;
try {
  await once(server.stdout, "data");
  b = await chromium.launch({
    channel: process.env.BROWSER_CHANNEL || "msedge",
  });
  const p = await b.newPage({
    viewport: { width: 1366, height: 850 },
    permissions: ["clipboard-read", "clipboard-write"],
  });
  const btn = (name) => p.getByRole("button", { name, exact: true });
  const click = (name) => btn(name).click();
  const check = async (t) => p.getByText(t).first().waitFor();
  const save = async () => {
    await click("Preview");
    await click("Confirm");
    await p.locator("dialog").waitFor({ state: "detached" });
  };
  p.setDefaultTimeout(7000);
  await p.route("**/api", async (r) => {
    await p.waitForTimeout(180);
    await r.continue();
  });
  await p.goto(url);
  await check("Reading invoice ledger");
  await click("20");
  await check("Consolidate through");
  await p.keyboard.press("Tab");
  assert.equal(
    await p.evaluate(() => document.activeElement.tagName),
    "BUTTON",
  );
  await click("Compare memory");
  await check("Memory off");
  for (const [n, t] of [
    ["1", "preferred process unknown"],
    ["5", "Check PO"],
    ["20", "Consolidate through"],
  ]) {
    await click(n);
    await p.locator(".card").filter({ hasText: t }).waitFor();
  }
  await p.locator(".phrase").first().click();
  assert(p.url().includes("E015"));
  await p.locator(".card a").first().click();
  assert(p.url().includes("E015"));
  await click("Hide comparison");
  await p.locator(".card textarea").fill("Please confirm receipt.");
  await click("Copy");
  await check("Copied locally");
  await click("Approve locally");
  await check("Previous decision · Approved");
  await click("Reject");
  await check("Previous decision · Rejected");
  await click("＋ Log event");
  await p.locator("[name=note]").fill("Use the receipt number in the subject");
  await p
    .locator("[name=fact]")
    .selectOption({ label: "Goods receipt number in subject" });
  await save();
  await p.reload();
  await p.getByText("INV-1051", { exact: false }).first().click();
  await check("Confirm goods receipt");
  await p.locator(".row").filter({ hasText: "INV-1038" }).click();
  await check("Open dispute");
  await p.locator(".row").filter({ hasText: "INV-1049" }).click();
  await check("preferred process unknown");
  await click("Snooze");
  await p.locator("[name=until]").fill("2026-12-20");
  await save();
  await check("Snoozed through");
  for (const date of ["2026-12-24", "2026-12-16"]) {
    await click("＋ Log event");
    await p.locator("[name=kind]").selectOption("Promise");
    await p.locator("[name=until]").fill(date);
    await save();
  }
  await check("Conflicting promise dates");
  assert.equal(await p.locator(".card textarea").count(), 0);
  await click("＋ Log event");
  const withdrawal = p.locator("[name=replaces]");
  const badPromise = await withdrawal
    .locator("option")
    .filter({ hasText: "2026-12-16" })
    .getAttribute("value");
  await withdrawal.selectOption(badPromise);
  await save();
  await check("Snoozed through");
  assert.equal(
    await p.getByText("Conflicting promise dates", { exact: false }).count(),
    0,
  );
  await click("Memory trace");
  await click("Retry & refresh");
  await p.locator("dialog").waitFor({ state: "detached" });
  await p.getByPlaceholder("Search buyer or invoice").fill("absent");
  await check("No matches");
  await p.getByPlaceholder("Search buyer or invoice").fill("");
  await click("＋ New");
  for (const [k, v] of Object.entries({
    buyer:
      "Very long synthetic manufacturing and engineering services enterprise industries",
    ref: "NEW-1",
    issued: "2026-10-01",
    due: "2026-11-02",
    amount: "98000000000",
  }))
    await p.locator("[name=" + k + "]").fill(v);
  await save();
  await check("NEW-1");
  await p.setViewportSize({ width: 390, height: 844 });
  assert(await p.evaluate(() => document.body.scrollWidth <= innerWidth));
  await click("← Invoices");
  await click("Import CSV");
  await p
    .locator("[name=csv]")
    .fill(
      "ref,buyer,issued,due,amount,currency,po,proof,grn\nX-1,New Buyer,2026-10-01,,40000,USD,,false,",
    );
  await save();
  await check("Confirm agreed");
  await click("← Invoices");
  await click("Reset demo");
  await click("Replace this synthetic checkpoint only");
  await check("Consolidate through");
  await p.screenshot({ path: "evidence/phone.png" });
  await p.emulateMedia({ media: "print" });
  await check("Working record");
  assert(!(await p.locator("header").isVisible()));
  const res = await fetch(url + "/api", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ op: "view", step: 20, bank: "foreign" }),
  });
  assert.equal(res.status, 400);
  console.log(
    "PASS • browser journey, mobile, print, delayed API and forbidden bank",
  );
} finally {
  await b?.close();
  server.kill();
}
