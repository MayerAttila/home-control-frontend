import { capabilities } from "../../platform";
import { Acquisition } from "./Acquisition";
import { Versions } from "../releases/Versions";
import { PlayButtons } from "../media/Playback";
import { useEffect, useState } from "react";
import { request, input, button } from "../media/library";
import { Artwork } from "./Artwork";
import type { Card } from "./catalog";
type Info = {
  originalTitle?: string;
  genres: string[];
  minutes?: number;
  date?: string;
  cast: { name: string; role: string; photo?: string }[];
  seasons: { n: number; title: string; count: number }[];
  similar: Card[];
};
type Episode = {
  n: number;
  title: string;
  date?: string;
  minutes?: number;
  summary?: string;
  still?: string;
};
type Result = {
  error?: string;
  info?: Info;
  episodes?: Episode[];
  available?: string[];
  episodeIds?: Record<string, string>;
};
function image(path?: string) {
  return path && /^\/[\w-]+\.jpg$/.test(path)
    ? "https://image.tmdb.org/t/p/w185" + path
    : undefined;
}
export function Details({
  card,
  links,
  select,
  initialSeason,
}: {
  card: Card;
  initialSeason?: number;
  links?: Record<string, string>;
  select: (c: Card) => void;
}) {
  const [episodeIds, map] = useState<Record<string, string>>({});
  const [info, set] = useState<Info>(),
    [season, pick] = useState<number>(),
    [episodes, list] = useState<Episode[]>(),
    [owned, index] = useState<string[]>(),
    [error, warn] = useState(""),
    [seasonError, issue] = useState("");
  const id = links?.[card.id],
    tv = card.id.startsWith("tv:");
  useEffect(() => {
    let active = true;
    request("discover", { detail: card.id }).then((r: Result) => {
      if (!active) return;
      if (!r.info) {
        warn(r.error || "Az adatlap nem érhető el.");
        return;
      }
      set(r.info);
      pick(
        initialSeason ??
          (r.info.seasons.find((s) => s.n > 0) || r.info.seasons[0])?.n,
      );
    });
    return () => {
      active = false;
    };
  }, [card.id, initialSeason]);
  useEffect(() => {
    let active = true;
    index(undefined);
    map({});
    if (tv && id)
      request("seriesInventory", { id }).then((r: Result) => {
        if (active) {
          index(r.available);
          map(r.episodeIds || {});
        }
      });
    else if (links && !id) index([]);
    return () => {
      active = false;
    };
  }, [id, tv, !!links]);
  useEffect(() => {
    if (season == null) return;
    let active = true;
    list(undefined);
    issue("");
    request("discover", { detail: card.id, season }).then((r: Result) => {
      if (!active) return;
      list(r.episodes);
      issue(r.error || "");
    });
    return () => {
      active = false;
    };
  }, [card.id, season]);
  const today = new Date().toLocaleDateString("sv-SE");
  if (!info) return <p role="status">{error || "Adatlap betöltése…"}</p>;
  return (
    <div className="space-y-6 rounded-2xl border border-white/10 bg-slate-900/70 p-5">
      <div className="flex flex-wrap items-center gap-2 text-sm text-slate-300">
        {!tv && capabilities.desktop && (
          <Acquisition key={card.id} card={card} owned={!!id} />
        )}
        {!tv && (
          <Versions
            card={card}
            originalTitle={info.originalTitle}
            owned={!!id}
          />
        )}
        {!tv && id && <PlayButtons id={id} />}
        {info.date}{" "}
        {info.minutes
          ? " · " + info.minutes + " perc" + (tv ? " / rész" : "")
          : ""}
        {info.genres.map((g) => (
          <span className="rounded-full bg-slate-800 px-3 py-1" key={g}>
            {g}
          </span>
        ))}
        {id ? (
          <button
            className={button + " ml-auto"}
            onClick={async () => {
              const r = await request("web", { id });
              warn(r.error || "");
            }}
          >
            Megnyitás Jellyfinben ↗
          </button>
        ) : (
          <span className="ml-auto">
            {links ? "Nincs a médiatárban" : "Jellyfin nem elérhető"}
          </span>
        )}
      </div>
      {error && <p role="alert">{error}</p>}
      {info.cast.length > 0 && (
        <div>
          <h3 className="mb-3 text-lg font-semibold">Szereplők</h3>
          <div className="flex gap-4 overflow-x-auto pb-3">
            {info.cast.map((p, i) => (
              <div key={i} className="w-24 shrink-0 text-center text-xs">
                <div className="mx-auto mb-2 grid size-16 place-items-center overflow-hidden rounded-full bg-slate-700 text-lg">
                  {image(p.photo) ? (
                    <img
                      alt=""
                      className="size-full object-cover"
                      loading="lazy"
                      src={image(p.photo)}
                    />
                  ) : (
                    p.name[0]
                  )}
                </div>
                {p.name}
                <p className="mt-1 text-slate-400">{p.role}</p>
              </div>
            ))}
          </div>
        </div>
      )}
      {season != null && (
        <div>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-lg font-semibold">Epizódok</h3>
            <select
              className={input}
              aria-label="Évad"
              value={season}
              onChange={(e) => pick(+e.target.value)}
            >
              {info.seasons.map((s) => (
                <option key={s.n} value={s.n}>
                  {s.title} · {s.count} rész
                </option>
              ))}
            </select>
          </div>
          <div className="mb-3 flex flex-wrap items-center gap-2">
            {capabilities.desktop && season > 0 && (
              <Acquisition
                key={card.id + ":" + season}
                card={card}
                season={season}
                owned={
                  !!episodes?.length &&
                  episodes.every((e) => owned?.includes(season + ":" + e.n))
                }
              />
            )}
            <Versions
              key={season}
              card={card}
              originalTitle={info.originalTitle}
              season={season}
            />
          </div>
          {seasonError ||
            (!episodes
              ? "Betöltés…"
              : !episodes.length
                ? "Nincsenek epizódok."
                : null)}
          <div className="max-h-96 divide-y divide-white/10 overflow-auto">
            {episodes?.map((e) => {
              const has = owned?.includes(season + ":" + e.n),
                future = e.date && e.date > today;
              return (
                <details key={e.n} className="py-3 text-sm">
                  <summary className="cursor-pointer">
                    <span className="inline-flex w-[92%] flex-wrap gap-2 align-top">
                      <b>
                        {e.n}. {e.title}
                      </b>
                      <span className="text-slate-400">
                        {e.date}
                        {e.minutes ? " · " + e.minutes + " perc" : ""}
                      </span>
                      <span
                        className={
                          "ml-auto " +
                          (has
                            ? "text-teal-300"
                            : future || !owned || !e.date
                              ? "text-slate-400"
                              : "text-amber-300")
                        }
                      >
                        {has
                          ? "✓ Jellyfin"
                          : future
                            ? "Hamarosan"
                            : !e.date
                              ? "Nincs dátum"
                              : !owned
                                ? "Ismeretlen"
                                : "Hiányzik"}
                      </span>
                    </span>
                  </summary>
                  <div className="my-2">
                    <Versions
                      key={season + ":" + e.n}
                      card={card}
                      originalTitle={info.originalTitle}
                      season={season}
                      episode={e.n}
                      owned={has}
                    />
                  </div>
                  {episodeIds[season + ":" + e.n] && (
                    <PlayButtons compact id={episodeIds[season + ":" + e.n]} />
                  )}
                  <div className="mt-3 flex flex-wrap gap-3 text-slate-300">
                    {image(e.still) && (
                      <img
                        loading="lazy"
                        className="w-36 rounded-lg"
                        alt=""
                        src={image(e.still)}
                      />
                    )}
                    <p className="min-w-40 flex-1">
                      {e.summary || "Nincs magyar leírás."}
                    </p>
                  </div>
                </details>
              );
            })}
          </div>
        </div>
      )}
      {!!info.similar.length && (
        <div>
          <h3 className="mb-3 text-lg font-semibold">
            {tv ? "Hasonló sorozatok" : "Hasonló filmek"}
          </h3>
          <div className="flex gap-3 overflow-x-auto pb-3">
            {info.similar.map((c) => (
              <button
                key={c.id}
                onClick={() => select(c)}
                className="w-28 shrink-0 text-left text-sm hover:text-teal-300"
              >
                <div className="relative mb-2 aspect-[2/3] overflow-hidden rounded-xl">
                  <Artwork card={c} />
                </div>
                <p className="truncate">{c.title}</p>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
