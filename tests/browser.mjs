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
  for (const width of [1280, 390]) {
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
    for (const name of [
      "Távirányító",
      "Média",
      "Letöltések",
      "Felfedezés",
      "Szerver",
      "Naptár",
      "Áttekintés",
    ]) {
      await page
        .getByRole("navigation")
        .getByRole("button", { name, exact: true })
        .click({ timeout: 3000 });
      if (name === "Média")
        assert.equal(await page.getByText("Megosztás és tükrözés").count(), 0);
      if (name === "Szerver")
        await page.getByText("CPU", { exact: true }).waitFor({ timeout: 3000 });
    }
    assert.deepEqual(errors, []);
    await page.close();
    console.log("Web preview OK", width);
  }
} finally {
  await browser?.close();
  await server.close();
}
