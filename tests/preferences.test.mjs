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

test("Release badges distinguish bilingual audio, subtitles and missing data", async () => {
  const { badges } = await import("../src/features/releases/preferences.ts");
  assert.deepEqual(badges("Tulsa.King.S04.1080p.AMZN.HUN.ENG-PTHD HUN"), {
    resolution: "Full HD · 1080p",
    languages: ["Magyar", "Angol"],
    known: true,
  });
  assert.deepEqual(badges("720p.ENG.HUNSUB").languages, ["Angol"]);
  assert.deepEqual(badges("WEBRip.MULTI").languages, ["Többnyelvű"]);
  assert.equal(badges("2160p.HUN").resolution, "4K · 2160p");
  assert.equal(badges("WEBRip.x264").known, false);
});

test("nCore categories identify audio separately from subtitle labels", async () => {
  const { badges, hungarianSub } =
    await import("../src/features/releases/preferences.ts");
  const name = "The.Hunger.Games.2026.1080p.WEB.h264-ETHEL";
  assert.deepEqual(badges(name, "eng").languages, ["Angol"]);
  assert.deepEqual(badges(name, "hun").languages, ["Magyar"]);
  assert.deepEqual(badges("Show.HUN.ENG", "hun").languages, [
    "Magyar",
    "Angol",
  ]);
  assert.equal(preferred(name, "hun"), true);
  assert.equal(audio("Example.HUN", "eng"), false);
  assert.equal(audio("Example.ENG", "hun"), true);
  assert.equal(rank(name, null), rank(name));
  assert.ok(rank(name, "hun") < rank(name, "eng"));
  assert.equal(hungarianSub(name), false);
  for (const tag of [
    "HUNSUB",
    "SUB.HU",
    "HUN.SUBS",
    "[Hungarian subtitles]",
    "Magyar.felirat",
  ]) {
    const title = name + "." + tag;
    assert.equal(hungarianSub(title), true);
    assert.equal(audio(title), false);
    assert.deepEqual(badges(title, "eng").languages, ["Angol"]);
  }
  assert.equal(hungarianSub("Film.ENG.SUB"), false);
});
