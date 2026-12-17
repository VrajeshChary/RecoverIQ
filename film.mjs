import { chromium } from "playwright";
import { writeFileSync } from "node:fs";
const browser = await chromium.launch({ channel: "msedge" });
const page = await browser.newPage({
  viewport: { width: 1440, height: 810 },
  deviceScaleFactor: 4 / 3,
  recordVideo: { dir: "private", size: { width: 1920, height: 1080 } },
});
const url = "http://127.0.0.1:4193";
const b = (name) => page.getByRole("button", { name, exact: true });
const marks = [];
const start = Date.now();
const at = async (s) =>
  page.waitForTimeout(Math.max(0, start + s * 1000 - Date.now()));
const snap = async (name) => {
  marks.push([name, (Date.now() - start) / 1000]);
  await page.screenshot({ path: "evidence/" + name + ".png" });
};
const click = async (label) => {
  await b(label).hover();
  await b(label).click();
};
try {
  page.setDefaultTimeout(50000);
  await page.goto(url);
  await b("Compare memory").waitFor();
  await snap("cold");
  await at(13);
  await page.locator("blockquote").hover();
  await at(30);
  await click("Compare memory");
  await snap("off");
  await at(49);
  await click("5");
  await page.locator(".card a").waitFor();
  await snap("five");
  await at(65);
  await page.locator(".card a").click();
  await snap("source");
  await at(75);
  await page.evaluate(() => scrollTo(0, 0));
  await click("20");
  await page.locator(".card a").filter({ hasText: "E015" }).waitFor();
  await snap("comparison");
  await at(90);
  await click("Memory trace");
  await snap("trace");
  await at(100);
  await click("Close");
  await click("Hide comparison");
  await snap("console");
  await at(108);
  await click("＋ Log event");
  await page
    .locator("[name=note]")
    .pressSequentially(
      "For this buyer, include the goods receipt number in the subject.",
      { delay: 80 },
    );
  await page
    .locator("[name=fact]")
    .selectOption({ label: "Goods receipt number in subject" });
  await at(117);
  await click("Preview");
  await snap("preview");
  await at(122);
  await click("Confirm");
  await page.locator("dialog").waitFor({ state: "detached" });
  await at(137);
  await page.evaluate(() => sessionStorage.clear());
  await page.goto(url);
  await click("20");
  await page.locator("fieldset:not([disabled])").waitFor();
  await page.locator(".row").filter({ hasText: "INV-1051" }).click();
  await page
    .locator(".card")
    .filter({ hasText: "Confirm goods receipt" })
    .waitFor();
  await click("Compare memory");
  await snap("twist");
  await at(164);
  await page.locator(".row").filter({ hasText: "INV-1049" }).click();
  await page
    .locator(".card")
    .filter({ hasText: "preferred process unknown" })
    .waitFor();
  await snap("isolation");
  await at(179);
  await page.locator(".row").filter({ hasText: "INV-1038" }).click();
  await page.locator(".card").filter({ hasText: "Open dispute" }).waitFor();
  await snap("hold");
  await at(194);
  await click("5");
  await page.locator(".card a").waitFor();
  await at(210);
  writeFileSync("evidence/film.json", JSON.stringify(marks));
} finally {
  await page.close();
  await page.video().saveAs("private/walkthrough.webm");
  await browser.close();
}
