import assert from "node:assert/strict";
import { createServer } from "node:http";
import { createHash, randomBytes } from "node:crypto";
import { chromium } from "playwright-core";
import { gateway } from "../scripts/local-web.mjs";
const token = randomBytes(32).toString("hex"),
  clientId = "a".repeat(64),
  bytes = Buffer.alloc(610000, 17);
const calls = [],
  chunks = [],
  errors = [];
let finished = false,
  statusError = true;
function listen(server) {
  return new Promise((ok) =>
    server.listen(0, "127.0.0.1", () =>
      ok("http://127.0.0.1:" + server.address().port),
    ),
  );
}
const mock = createServer(async (req, res) => {
  if (req.headers.authorization || req.headers["x-hc-client"])
    errors.push("Invalid session");
  const send = (data) =>
    res
      .writeHead(200, { "content-type": "application/json" })
      .end(JSON.stringify(data));
  if (req.url === "/api/v1/session")
    return send({
      id: clientId,
      csrf: "test",
      devices: [],
      expires: Math.floor(Date.now() / 1000) + 3600,
    });
  if (req.method === "POST" && req.headers["x-hc-csrf"] !== "test")
    errors.push("Missing CSRF");
  const parts = [];
  for await (const part of req) parts.push(part);
  if (req.url.endsWith("/uploads/movies")) {
    calls.push("lost-response");
    return res.destroy();
  }
  const body = parts.length ? JSON.parse(Buffer.concat(parts)) : {};
  const { action, input: p } = body;
  calls.push(action || req.url);
  if (req.url.startsWith("/api/v1/media/video/")) {
    if (req.headers.range !== "bytes=2-4") errors.push("Missing range");
    return res
      .writeHead(206, {
        "content-type": "video/mp4",
        "content-range": "bytes 2-4/10",
      })
      .end("abc");
  }
  if (req.url.endsWith("/monitor/status"))
    return send({
      version: 1,
      cpu: 37,
      memory: 22,
      total: 900000000,
      free: 30000000,
      uptime: 100,
      services: { Jellyfin: true },
      remote: "",
    });
  if (
    statusError &&
    req.url.endsWith("/devices/tv") &&
    ["status", "serverStatus"].includes(action)
  )
    return res.writeHead(503, { "content-type": "application/json" }).end("{}");
  if (req.url.endsWith("/devices/tv"))
    return send({
      devices: [{ ip: "192.0.2.11", id: "fixture", name: "Test TV" }],
      online: true,
      power: "on",
      paired: true,
      volume: 22,
      message: "OK",
    });
  if (action === "profile")
    return send({
      active: "test",
      name: "Test",
      profiles: [{ id: "test", name: "Test" }],
    });
  if (action === "personal")
    return send({
      owner: "test",
      today: new Date().toLocaleDateString("sv-SE"),
      cards: [],
      events: [],
      alerts: [],
      fresh: [],
      loading: false,
    });
  if (action === "libraryUpload") {
    if (p.owner !== "test") errors.push("Invalid profile");
    switch (p.op) {
      case "storage":
        return send({
          folders: [{ type: "movies", name: "Movies", location: "/movies" }],
          disks: [],
        });
      case "suggest":
        return send({
          choices: p.rows.map((r) => ({
            ...r,
            title: "Example",
            season: 1,
            episode: 1,
            type: "movies",
          })),
        });
      case "preview":
        return send({ paths: ["/movies/Example/Example.mp4"] });
      case "begin":
        return send({ id: "test" });
      case "chunk": {
        const data = Buffer.from(p.data, "base64");
        chunks.push(data);
        return send({ offset: p.offset + data.length });
      }
      case "finish":
        finished =
          p.digest === createHash("sha256").update(bytes).digest("hex");
        return send({ ok: finished, refreshed: true });
    }
  }
  return send({ items: [], resume: [], jobs: [] });
});
const base = await listen(mock);
const server = gateway({ base }),
  origin = await listen(server);
let browser;
try {
  assert.equal((await fetch(origin + "/api/v1/monitor/status")).status, 403);
  assert.equal(
    (
      await fetch(origin + "/api/v1/monitor/status", {
        headers: { origin: "https://other.invalid" },
      })
    ).status,
    403,
  );
  browser = await chromium.launch({
    channel: process.env.CHROME_CHANNEL || "chrome",
  });
  const page = await browser.newPage();
  page.setDefaultTimeout(4500);
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("request", (r) => {
    if (JSON.stringify(r.headers()).includes(token) || r.url().includes(token))
      errors.push("Credential exposed");
  });
  page.on("dialog", (d) => d.accept());
  await page.addInitScript(() => {
    localStorage.lgDevices = JSON.stringify([
      { ip: "192.0.2.11", id: "fixture", name: "Test TV" },
    ]);
  });
  await page.goto(origin);
  const checkCards = async (label) => {
    await page.getByText(label, { exact: true }).nth(1).waitFor();
  };
  const poll = async (fail) => {
    statusError = fail;
    await page.evaluate(() =>
      document.dispatchEvent(new Event("visibilitychange")),
    );
    await checkCards(fail ? "Állapot ismeretlen" : "Elérhető");
  };
  await checkCards("Állapot ismeretlen");
  await poll(false);
  await poll(true);
  assert.equal(await page.getByText(/Utolsó sikeres ellenőrzés/).count(), 2);
  await poll(false);
  const button = (name) =>
    page.getByRole("button", { name, exact: true }).first();
  await button("Szerver").click();
  await page.getByText("CPU", { exact: true }).waitFor();
  assert.ok(calls.includes("/api/v1/monitor/status"));
  await button("TV").click();
  await page.locator("#tv-list").selectOption("fixture");
  await button("Hangosítás").click();
  await page.waitForTimeout(100);
  assert.ok(calls.includes("up"));
  await button("Médiatár").click();
  assert.equal(await button("Mappa").count(), 0);
  const chooser = page.waitForEvent("filechooser");
  await page.locator("#library-import").click();
  await (
    await chooser
  ).setFiles({ name: "Example.mp4", mimeType: "video/mp4", buffer: bytes });
  await button("Előnézet").click();
  await button("Feltöltés").click();
  await page
    .getByText(/1 \/ 1 fájl feltöltve/)
    .first()
    .waitFor();
  assert.ok(finished);
  assert.deepEqual(Buffer.concat(chunks), bytes);
  assert.equal(chunks.length, 2);
  const range = await page.evaluate(async () => {
    const r = await fetch("/api/v1/media/video/" + "f".repeat(32), {
      headers: { range: "bytes=2-4" },
    });
    return [r.status, r.headers.get("content-range"), await r.text()];
  });
  assert.deepEqual(range, [206, "bytes 2-4/10", "abc"]);
  await button("Letöltések").click();
  await button("Új letöltés").click();
  await page.locator("input[name=torrent]").setInputFiles({
    name: "fixture.torrent",
    mimeType: "application/x-bittorrent",
    buffer: Buffer.from("d4:test4:datae"),
  });
  await button("Küldés a Jetsonra").click();
  await page
    .getByText(/Nincs visszaigazolás/)
    .first()
    .waitFor();
  assert.equal(calls.filter((x) => x === "lost-response").length, 1);
  assert.ok(
    calls
      .slice(calls.indexOf("lost-response") + 1)
      .includes("/api/v1/media/transfers"),
  );
  assert.deepEqual(errors, []);
  console.log(
    "Browser HTTP, TV, monitor, multi-chunk upload and video Range OK",
  );
} catch (e) {
  console.error(errors, calls.slice(-16));
  throw e;
} finally {
  await browser?.close();
  server.close();
  mock.close();
}
