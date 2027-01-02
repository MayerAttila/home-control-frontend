import assert from "node:assert/strict";
import { chromium } from "playwright-core";
import { preview } from "vite";
const server = await preview({
  mode: "pwa",
  preview: { host: "127.0.0.1", port: 0 },
});
let browser;
try {
  browser = await chromium.launch({
    channel: process.env.CHROME_CHANNEL || "chrome",
  });
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
  });
  page.setDefaultTimeout(6000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  let user = null;
  await page.route("**/api/v1/**", async (route) => {
    const r = route.request();
    if (r.url().endsWith("/identity")) {
      const { op, name } = r.postDataJSON();
      if (op === "login")
        user = {
          name,
          id: name,
          role: name === "owner" ? "admin" : "user",
          rights: { library: "read" },
        };
      if (op === "logout") user = null;
      return route.fulfill({ json: { user } });
    }
    await route.fulfill({ json: { items: [], error: "Teszt" } });
  });
  await page.goto("http://127.0.0.1:" + server.httpServer.address().port);
  const button = (name) => page.getByRole("button", { name, exact: true });
  const login = async (name) => {
    await page.locator("input[autocomplete=username]").fill(name);
    await page.locator("#hc-password").fill("test-only");
    await page.locator("#hc-password").press("Enter");
    await button("Kijelentkezés a Home Controlból").waitFor();
  };
  await login("viewer");
  const nav = page.getByRole("navigation", { name: "Főmenü" });
  assert.equal(await nav.getByRole("button").count(), 1);
  assert.ok(await nav.getByRole("button", { name: "Médiatár" }).isVisible());
  await page.reload();
  await nav.waitFor();
  await button("Kijelentkezés a Home Controlból").click();
  await login("owner");
  await button("Továbbiak").click();
  await nav.getByRole("button", { name: "Felhasználók" }).waitFor();
  await button("Kijelentkezés a Home Controlból").click();
  await page.locator("#hc-password").waitFor();
  assert.equal(user, null);
  assert.deepEqual(errors, []);
  console.log("PWA account navigation OK");
} finally {
  await browser?.close();
  await server.close();
}
