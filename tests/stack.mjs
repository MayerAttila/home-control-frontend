// The parent repository starts the API with in-memory Media and Monitor fixtures.
import assert from "node:assert/strict";
import { chromium } from "playwright-core";
import { gateway } from "../scripts/local-web.mjs";
const server = gateway({
  base: process.env.HC_API_URL,
});
await new Promise((ok) =>
  server.listen(
    Number(new URL(process.env.HC_WEB_ORIGIN).port),
    "127.0.0.1",
    ok,
  ),
);
let browser;
try {
  browser = await chromium.launch({
    channel: process.env.CHROME_CHANNEL || "chrome",
  });
  const page = await browser.newPage();
  page.setDefaultTimeout(5000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("http://127.0.0.1:" + server.address().port);
  await page.getByLabel("Párosítókód").fill(process.env.HC_TEST_PAIR);
  await page.getByRole("button", { name: "Bejelentkezés" }).click();
  await page.getByText("Az otthonom").waitFor();
  const cookie = (await page.context().cookies()).find(
    (c) => c.name === "__Host-hc",
  );
  assert.ok(cookie?.secure && cookie.httpOnly && cookie.sameSite === "Strict");
  await page.reload();
  const nav = page.getByRole("navigation");
  const metrics = page.waitForResponse((r) =>
    r.url().endsWith("/monitor/status"),
  );
  await nav.getByText("Szerver").click();
  assert.equal((await metrics).status(), 200);
  await page.getByText("CPU", { exact: true }).waitFor();
  await nav.getByText("Letöltések").click();
  await page.getByText("Új letöltés").waitFor();
  await page.getByRole("button", { name: "Munkamenetek" }).click();
  await page.getByRole("button", { name: "Kijelentkezés" }).click();
  await page.getByLabel("Párosítókód").waitFor();
  assert.deepEqual(errors, []);
  console.log("Chrome -> local gateway -> FastAPI -> Monitor and Media OK");
} finally {
  await browser?.close();
  server.close();
}
