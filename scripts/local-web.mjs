// Opt-in local development only. No listener on LAN or public interfaces.
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";

import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import { pathToFileURL } from "node:url";
const types = {
  html: "text/html; charset=utf-8",
  js: "text/javascript",
  css: "text/css",
  svg: "image/svg+xml",
  png: "image/png",
  webmanifest: "application/manifest+json",
};
const routes = new Set([
  "GET session",
  "POST session/login",
  "POST session/revoke",
  "GET monitor/status",
  "POST weather",
  "POST devices/tv",
  "POST media/jellyfin",
  "POST media/catalog",
  "GET media/transfers",
  "POST media/transfers/control",
  "POST media/uploads/movies",
  "POST media/uploads/series",
  "POST media/releases/search",
  "GET media/downloads",
  "POST media/downloads",
  "POST media/control",
  "GET media/targets",
]);
export function gateway({ base = "http://127.0.0.1:8780" }) {
  if (!/^http:\/\/127[.]0[.]0[.]1:\d{1,5}$/.test(base))
    throw Error("Ellenőrizd a helyi API-alagutat.");
  const server = createServer(async (req, res) => {
    const host = "127.0.0.1:" + server.address().port;
    res.setHeader("Cache-Control", "no-store");
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("X-Frame-Options", "DENY");
    res.setHeader("Referrer-Policy", "no-referrer");
    const fail = (status) => {
      if (res.headersSent) res.destroy();
      else res.writeHead(status).end();
    };
    try {
      if (
        req.headers.host !== host ||
        (req.headers.origin && req.headers.origin !== "http://" + host)
      )
        return fail(403);
      const url = new URL(req.url, "http://" + host);
      if (url.origin !== "http://" + host) return fail(403);
      const path = url.pathname;
      if (!path.startsWith("/api/v1/")) {
        if (
          req.method !== "GET" ||
          !(
            [
              "/",
              "/offline.html",
              "/sw.js",
              "/manifest.webmanifest",
              "/icon.svg",
              "/icon-180.png",
              "/icon-192.png",
              "/icon-512.png",
            ].includes(path) || /^\/assets\/[\w.-]+\.(js|css|svg)$/.test(path)
          )
        )
          return fail(404);
        const file = path === "/" ? "/index.html" : path;
        const data = await readFile(new URL("../dist" + file, import.meta.url));
        res
          .writeHead(200, { "content-type": types[file.split(".").pop()] })
          .end(data);
        return;
      }
      const route = path.slice(8);
      const video =
        req.method === "GET" && /^media\/video\/[\da-f]{32}$/i.test(route);
      if (
        req.headers["sec-fetch-site"] !== "same-origin" ||
        (!video && req.headers["x-home-control"] !== "web")
      )
        return fail(403);
      if (!video && !routes.has(req.method + " " + route)) return fail(404);
      const headers = {
        "x-home-control": "web",
        "sec-fetch-site": "same-origin",
        ...(req.headers.origin ? { origin: req.headers.origin } : {}),
        ...(req.headers["x-hc-csrf"]
          ? { "x-hc-csrf": req.headers["x-hc-csrf"] }
          : {}),
        ...(req.headers.cookie
          ? {
              cookie: req.headers.cookie
                .split("; ")
                .filter((v) => v.startsWith("__Host-hc="))
                .join("; "),
            }
          : {}),
        "accept-encoding": "identity",
      };
      if (video && req.headers.range) headers.range = req.headers.range;
      const parts = [];
      if (req.method === "POST") {
        if (req.headers.origin !== "http://" + host) return fail(403);
        const binary = route.startsWith("media/uploads/");
        const limit = binary
          ? 10485760
          : route === "media/jellyfin"
            ? 1048576
            : 4096;
        if (!(Number(req.headers["content-length"]) <= limit)) return fail(413);
        headers["content-type"] = binary
          ? "application/octet-stream"
          : "application/json";
        for await (const part of req) parts.push(part);
      }
      const controller = new AbortController();
      res.on("close", () => controller.abort());
      const r = await fetch(base + path + (video ? url.search : ""), {
        method: req.method,
        headers,
        body: req.method === "POST" ? Buffer.concat(parts) : undefined,
        redirect: "error",
        signal: controller.signal,
      });
      for (const name of [
        "x-request-id",
        "content-type",
        "content-length",
        "content-range",
        "accept-ranges",
      ])
        if (r.headers.has(name)) res.setHeader(name, r.headers.get(name));
      if (route.startsWith("session/") && r.headers.has("set-cookie"))
        res.setHeader("set-cookie", r.headers.get("set-cookie"));
      res.writeHead(r.status);
      if (!r.body) return res.end();
      await pipeline(Readable.fromWeb(r.body), res);
    } catch (e) {
      fail(e.code === "ENOENT" ? 404 : 502);
    }
  });
  return server;
}
if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const server = gateway({
    base: process.env.HC_API_URL,
  });
  server.listen(4180, "127.0.0.1", () =>
    console.log("Home Control · http://127.0.0.1:4180"),
  );
}
