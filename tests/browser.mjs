import assert from "node:assert/strict";
import { chromium } from "playwright-core";
import { preview } from "vite";
const server = await preview({
  mode: "demo",
  preview: { host: "127.0.0.1", port: 0 },
});
let browser;
try {
  browser = await chromium.launch({
    channel: process.env.CHROME_CHANNEL || "chrome",
  });
  const origin = "http://127.0.0.1:" + server.httpServer.address().port;
  for (const width of [1280, 320, 390, 430]) {
    const page = await browser.newPage({ viewport: { width, height: 840 } });
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("request", (r) => {
      if (!r.url().startsWith(origin + "/") && !r.url().startsWith("data:"))
        errors.push(r.url());
    });
    await page.goto(origin);
    await page
      .getByText("Az otthonom", { exact: true })
      .waitFor({ timeout: 5000 });
    await page.getByText(/Böngészős előnézet/).waitFor();
    await page
      .getByText("Nappali · LG webOS", { exact: true })
      .first()
      .waitFor({ timeout: 3000 });
    assert.equal(
      await page.evaluate(
        () => !!(window.desktop || window.library || window.downloads),
      ),
      false,
    );
    assert.equal(
      await page.getByRole("button", { name: "Kilépés" }).count(),
      0,
    );
    if (width === 1280) {
      const rail = page.locator("aside").first();
      const label = rail.locator("nav .rail-label").first();
      const content = page.locator("main > div").last();
      const bounds = await content.boundingBox();
      async function expectRail(expanded) {
        await page.waitForFunction(
          (open) => {
            const rail = document.querySelector("aside");
            const label = rail.querySelector("nav .rail-label");
            return (
              rail.offsetWidth === (open ? 224 : 72) &&
              getComputedStyle(label).opacity === (open ? "1" : "0")
            );
          },
          expanded,
          { timeout: 2000 },
        );
        assert.equal((await content.boundingBox()).x, bounds.x);
        assert.equal((await content.boundingBox()).width, bounds.width);
      }
      await page.mouse.move(600, 16);
      await expectRail(false);
      for (const w of [1920, 2560, width]) {
        await page.setViewportSize({ width: w, height: 840 });
        const area = await content.boundingBox();
        assert.equal(area.x, 72);
        assert.equal(area.x + area.width, w);
        assert.equal(
          await page.evaluate(() => document.documentElement.scrollWidth),
          w,
        );
      }
      await rail.hover();
      await expectRail(true);
      await label.click();
      await expectRail(false);
      await page.mouse.move(600, 300);
      await expectRail(false);
      await page.keyboard.press("Tab");
      await expectRail(true);
      await page.mouse.click(600, 16);
      await expectRail(false);
    }
    const toast = page.getByRole("region", { name: "Értesítés", exact: true });
    await toast
      .getByText("Big Buck Bunny", { exact: false })
      .waitFor({ timeout: 3000 });
    assert.equal(await toast.count(), 1);
    if (width === 1280) {
      const settings = page
        .getByRole("navigation")
        .getByRole("button", { name: "Beállítások" });
      assert.ok((await settings.boundingBox()).y > 700);
      const box = await toast.boundingBox();
      assert.ok(box.x + box.width > 1240 && box.y + box.height > 700);
    }
    if (width < 768) {
      await page
        .getByRole("navigation")
        .getByRole("button", { name: "TV", exact: true })
        .click();
      await page.locator("#tv-list").selectOption("demo", { timeout: 3000 });
      const volume = page
        .getByRole("button", { name: "Hangosítás", exact: true })
        .first();
      await volume.waitFor({ timeout: 3000 });
      const box = await toast.boundingBox();
      assert.ok(box.y + box.height <= (await volume.boundingBox()).y);
    }
    const close = toast.getByRole("button", { name: "Értesítés bezárása" });
    const layers = toast.locator("[data-toast-layer]");
    assert.equal(await layers.count(), 1);
    assert.doesNotMatch(await toast.innerText(), /Még 1 értesítés/);
    await toast.getByText("Big Buck Bunny", { exact: false }).click();
    await toast.getByText("Letöltés kész").waitFor({ timeout: 3000 });
    assert.match(await toast.innerText(), /Sintel/);
    assert.equal(await layers.count(), 0);
    await close.click();
    await toast.waitFor({ state: "detached", timeout: 3000 });
    for (const name of [
      "TV",
      "Médiatár",
      "Letöltések",
      "Felfedezés",
      "Szerver",
      "Beállítások",
      "Áttekintés",
    ]) {
      if (
        width < 768 &&
        ["Letöltések", "Szerver", "Beállítások"].includes(name)
      )
        await page
          .getByRole("button", { name: "Továbbiak", exact: true })
          .click({ timeout: 3000 });
      await page
        .getByRole("navigation")
        .getByRole("button", { name, exact: true })
        .click({ timeout: 3000 });
      if (name === "Médiatár")
        assert.equal(await page.getByText("Megosztás és tükrözés").count(), 0);
      if (name === "Szerver")
        await page.getByText("CPU", { exact: true }).waitFor({ timeout: 3000 });
      if (name === "Beállítások") {
        const settings = page.getByRole("region", { name: "Beállítások" });
        await settings
          .getByRole("button", { name: "Égkék" })
          .click({ timeout: 3000 });
        await page
          .locator('html[data-accent="sky"]')
          .waitFor({ timeout: 3000 });
        await settings
          .getByRole("button", { name: "Csillag" })
          .click({ timeout: 3000 });
        await settings
          .getByRole("button", { name: "Csillag", pressed: true })
          .waitFor({ timeout: 3000 });
        const toggle = settings.getByRole("switch", {
          name: "Új megjelenések",
        });
        await toggle.click();
        await settings
          .getByRole("switch", { name: "Új megjelenések", checked: false })
          .waitFor({ timeout: 3000 });
        await settings.getByLabel("Helyiség vagy gép neve").fill("Dolgozó");
      }
      const overflow = await page.evaluate(() =>
        document.documentElement.scrollWidth > innerWidth
          ? [...document.querySelectorAll("main *")]
              .filter((x) => x.getBoundingClientRect().right > innerWidth)
              .slice(0, 4)
              .map((x) => x.className)
          : [],
      );
      assert.deepEqual(
        overflow,
        [],
        name + " " + width + " " + JSON.stringify(overflow),
      );
    }
    await page.waitForFunction(() => navigator.serviceWorker.controller, null, {
      timeout: 5000,
    });
    const urls = await page.evaluate(async () =>
      (await (await caches.open((await caches.keys())[0])).keys()).map(
        (x) => new URL(x.url).pathname,
      ),
    );
    assert.ok(
      urls.includes("/offline.html") &&
        urls.every((x) => /^\/(assets\/|offline\.|icon|manifest\.)/.test(x)),
    );
    await page.context().setOffline(true);
    await page.reload();
    await page
      .locator("body")
      .filter({ hasText: /offline|hálózat|kapcsolat/i })
      .waitFor({ timeout: 3000 });
    assert.deepEqual(errors, []);
    await page.close();
    console.log("Web preview OK", width);
  }
} finally {
  await browser?.close();
  await server.close();
}
