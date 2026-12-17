import { chromium } from "playwright";
import fs from "node:fs";
const browser = await chromium.launch({ channel: "msedge" });
const page = await browser.newPage({
  viewport: { width: 1920, height: 1080 },
  recordVideo: { dir: "private", size: { width: 1920, height: 1080 } },
});
page.setDefaultTimeout(65000);
page.on("pageerror", (e) => console.log(e.message));
const btn = (name) => page.getByRole("button", { name, exact: true });
const start = Date.now(),
  t = () => Math.round((Date.now() - start) / 100) / 10;
const trace = [];
const snap = async (name) => {
  trace.push([name, t()]);
  await page.screenshot({ path: "evidence/" + name + ".png" });
};
const wait = async (n) =>
  page.waitForTimeout(Math.max(0, n * 1000 - Date.now() + start));
try {
  await page.goto("http://127.0.0.1:4173");
  await page.evaluate(() => {
    sessionStorage.setItem("focus", JSON.stringify({ step: 1 }));
  });
  await page.reload();
  await btn("Compare memory").waitFor();
  await snap("cold");
  await wait(8);
  await btn("Compare memory").click();
  await wait(12);
  await btn("5").click();
  await page.locator(".card a").first().waitFor();
  await snap("five");
  await page.locator(".card a").first().click();
  await snap("source");
  await wait(29);
  await page.evaluate(() => scrollTo(0, 0));
  await btn("20").click();
  await page
    .locator(".card a")
    .getByText("E015")
    .or(page.locator(".card a").filter({ hasText: "E015" }))
    .first()
    .waitFor();
  await snap("comparison");
  await wait(47);
  await btn("Memory trace").click();
  await snap("trace");
  await wait(55);
  await btn("Close").click();
  await btn("Hide comparison").click();
  await snap("console");
  await wait(60);
  trace.push(["end", t()]);
  fs.writeFileSync("evidence/rehearsal.json", JSON.stringify(trace));
} finally {
  await page.close();
  await page.video().saveAs("private/pitch.webm");
  await browser.close();
}
