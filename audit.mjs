import fs from "node:fs";
import { execFileSync } from "node:child_process";
import { resolve, dirname } from "node:path";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";
import { chromium } from "playwright";
const files = execFileSync("git", ["ls-files", "-z"])
  .toString()
  .split("\0")
  .filter(Boolean);
const set = new Set(files.map((x) => resolve(x)));
let count = 0;
for (const file of files) {
  assert(!/^(private\/|\.env$)|\.sqlite/.test(file));
  const bytes = fs.readFileSync(file);
  if (process.env.HINDSIGHT_KEY)
    assert(!bytes.includes(process.env.HINDSIGHT_KEY));
  if (!file.endsWith(".md")) continue;
  for (const [, dest] of bytes.toString().matchAll(/\]\(([^)]+)\)/g)) {
    if (/^https?:/.test(dest)) continue;
    const path = resolve(dirname(file), dest.split("#")[0]);
    assert(set.has(path) && fs.readFileSync(path).length > 0, path);
    count++;
  }
}
assert(!fs.readFileSync("public/app.js").includes("HINDSIGHT_KEY"));
const browser = await chromium.launch({ channel: "msedge" });
try {
  const page = await browser.newPage();
  await page.goto(pathToFileURL(resolve("docs/calculator.html")).href);
  assert.match(await page.locator("output").innerText(), /250/);
  await page.locator("input").first().fill("100");
  assert.match(await page.locator("output").innerText(), /-30.00/);
  await page.goto("http://127.0.0.1:4173/");
  await page.getByText("Live Hindsight", { exact: false }).first().waitFor();
  await page.getByRole("button", { name: "Compare memory" }).click();
  await page.getByRole("button", { name: "20", exact: true }).click();
  await page.locator(".phrase").first().waitFor({ timeout: 110000 });
  assert.equal(
    await page.locator(".phrase").first().getAttribute("href"),
    "#eE015",
  );
  assert.equal(
    await page.locator(".phrase").last().getAttribute("href"),
    "#eE004",
  );
  assert.match(await page.locator(".total").innerText(), /90,000/);
  console.log(
    "PASS",
    count,
    "local links,",
    files.length,
    "tracked files checked, calculator and live comparison",
  );
} finally {
  await browser.close();
}
