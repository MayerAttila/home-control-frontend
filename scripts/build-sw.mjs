import { readFileSync, writeFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { createHash } from "node:crypto";
const dir = process.argv[2];
const paths = [
  "/offline.html",
  "/manifest.webmanifest",
  "/icon.svg",
  "/icon-180.png",
  "/icon-192.png",
  "/icon-512.png",
  ...readdirSync(join(dir, "assets"))
    .filter((x) => /\.(css|js|svg|png)$/.test(x))
    .map((x) => "/assets/" + x),
];
const source = readFileSync("scripts/service-worker.js", "utf8");
const hash = createHash("sha256").update(source);
for (const file of [...paths, "/index.html"])
  hash.update(file).update(readFileSync(join(dir, file)));
writeFileSync(
  join(dir, "sw.js"),
  source
    .replace("__BUILD__", JSON.stringify(hash.digest("hex")))
    .replace("__ASSETS__", JSON.stringify(paths)),
);
