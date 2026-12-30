import { test } from "node:test";
import assert from "node:assert/strict";
import {
  rank,
  audio,
  preferred,
} from "../src/features/releases/preferences.ts";

test("Hungarian HD titles outrank alternatives without hiding them", () => {
  const titles = ["1080p.ENG", "720p.HUN", "1080p.ENG.HuN", "2160p.HUN"];
  assert.deepEqual(
    titles.sort((a, b) => rank(a) - rank(b)),
    ["1080p.ENG.HuN", "720p.HUN", "2160p.HUN", "1080p.ENG"],
  );
  assert.equal(preferred("Movie.720p.HU"), true);
  assert.equal(preferred("Movie.2160p.HUN"), false);
});
test("Unknown, subtitle-only and English releases require manual choice", () => {
  for (const t of [
    "ENG",
    "MULTI",
    "DUAL",
    "ENG.HUNSUB",
    "HUN.SUB.ENG",
    "SUB.HU",
    "HUNTER",
  ])
    assert.equal(audio(t), false);
});

test("Season search uses the original title and retries localized titles only for empty results", async () => {
  const { searchTitles } =
    await import("../src/features/releases/preferences.ts");
  const calls = [];
  const lookup = async (title) => {
    calls.push(title);
    return { releases: title === "Tulsa King" ? [1] : [] };
  };
  await searchTitles("Tulsa királya", "Tulsa King", lookup);
  await searchTitles("Magyar cím", "Original", lookup);
  await searchTitles("Dune", "Dune", lookup);
  assert.deepEqual(calls, ["Tulsa King", "Original", "Magyar cím", "Dune"]);
});
