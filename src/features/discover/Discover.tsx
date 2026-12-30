import { capabilities } from "../../platform";
import { useReleases } from "../calendar/Releases";
import { Versions } from "../releases/Versions";
import { Details } from "./Details";
import { FiltersBar, type Filters } from "./Filters";
import { Tmdb } from "./Tmdb";
import logo from "./tmdb.svg";
import { useEffect, useState } from "react";
import {
  FiSearch,
  FiBookmark,
  FiPlay,
  FiCheck,
  FiChevronLeft,
  FiChevronRight,
  FiX,
} from "react-icons/fi";
import { request, button, input } from "../media/library";
import { samples, type Card } from "./catalog";
import { Artwork } from "./Artwork";
const feeds = {
  trending: "Felkapott",
  movie: "Filmek",
  tv: "Sorozatok",
  soon: "Hamarosan",
  saved: "Listám",
};
type Feed = keyof typeof feeds;
type Reply = {
  configured?: boolean;
  managed?: boolean;
  warning?: string;
  error?: string;
  demo?: boolean;
  cards?: Card[];
  ids?: string[];
  links?: Record<string, string>;
};
const load = (payload: object) =>
  request("discover", payload) as Promise<Reply>;
export function Discover({
  visible,
  savedRequest,
}: {
  visible: boolean;
  savedRequest: number;
}) {
  const [managed, setManaged] = useState(!capabilities.desktop);
  const [configured, configure] = useState(false),
    [revision, reload] = useState(0);
  const { cards: saved, save } = useReleases();
  const [feed, select] = useState<Feed>("trending"),
    [q, search] = useState("");
  const [cards, show] = useState<Card[]>(samples),
    [demo, preview] = useState(true),
    [loading, wait] = useState(false);
  const [filters, filter] = useState<Filters>({}),
    [links, link] = useState<Record<string, string>>();
  const [ids, library] = useState<string[]>(),
    [index, focus] = useState(0),
    [detail, open] = useState<Card>(),
    [error, warn] = useState(""),
    [message, tell] = useState("");
  useEffect(() => {
    if (savedRequest) {
      reset();
      filter({});
      select("saved");
      search("");
    }
  }, [savedRequest]);
  useEffect(() => {
    if (!visible) return;
    let active = true;
    request("discoverIds").then((r: Reply) => {
      if (active) {
        library(r.ids);
        link(r.links);
      }
    });
    return () => {
      active = false;
    };
  }, [visible]);
  useEffect(() => {
    if (!visible || feed === "saved") return;
    let active = true;
    wait(true);
    warn("");
    const timer = setTimeout(
      async () => {
        const r = await load({
          feed,
          query: feed === "soon" ? "" : q,
          filters: Object.values(filters).some(Boolean) ? filters : undefined,
        });
        if (!active) return;
        configure(!!r.configured);
        setManaged(!capabilities.desktop || !!r.managed);
        if (r.demo || r.error) {
          preview(true);
          show(samples);
          if (r.error) warn(r.error + " Mintakatalógus látható.");
        } else {
          preview(false);
          if (r.warning) warn(r.warning);
          show(r.cards || []);
        }
        wait(false);
      },
      q ? 350 : 0,
    );
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [filters, revision, feed, feed === "soon" ? "" : q, visible]);
  useEffect(() => {
    const refresh = () => {
      request("discoverIds").then((r: Reply) => {
        library(r.ids);
        link(r.links);
      });
    };
    if (visible) window.addEventListener("wishlist-ready", refresh);
    return () => window.removeEventListener("wishlist-ready", refresh);
  }, [visible]);
  if (!visible) return null;
  const rows = (feed === "saved" ? saved : cards).filter((c) => {
    if (
      (demo || feed === "saved" || feed === "soon") &&
      !c.title.toLowerCase().includes(q.trim().toLowerCase())
    )
      return false;
    return !["movie", "tv"].includes(feed) || c.id.startsWith(feed + ":");
  });
  const hero = detail || rows[index % rows.length];
  const marked = (c: Card) => saved.some((s) => s.id === c.id);
  async function toggle(c: Card) {
    tell(await save(c, !marked(c)));
  }
  function reset() {
    focus(0);
    open(undefined);
    tell("");
    warn("");
  }
  return (
    <section className="space-y-5">
      <header className="flex flex-wrap items-center justify-between gap-3 md:min-h-11 md:pr-14">
        <h1 className="text-2xl font-semibold">Felfedezés</h1>
        <label className="relative flex items-center">
          <FiSearch className="absolute left-3 text-slate-400" />
          <input
            className={input + " w-60 pl-10"}
            type="search"
            placeholder="Film vagy sorozat"
            aria-label="Keresés cím szerint"
            value={q}
            onChange={(e) => {
              reset();
              filter({});
              search(e.target.value);
            }}
          />
        </label>
      </header>
      {managed ? (
        <span className="ml-auto text-sm text-slate-400">
          Szerveres katalógus
        </span>
      ) : (
        <Tmdb
          connected={configured}
          refresh={() => {
            window.dispatchEvent(new Event("tmdb-change"));
            reset();
            select("trending");
            search("");
            reload((x) => x + 1);
          }}
        />
      )}
      <div className="flex flex-wrap items-center gap-2">
        {(Object.keys(feeds) as Feed[]).map((k) => (
          <button
            key={k}
            className={button}
            aria-pressed={feed === k}
            disabled={demo && k === "soon"}
            title={
              demo && k === "soon"
                ? "A premierekhez TMDB vagy Seerr szükséges"
                : undefined
            }
            onClick={() => {
              reset();
              filter({});
              select(k);
              search("");
            }}
          >
            {k === "saved" && <FiBookmark />}
            {feeds[k]}
            {k === "saved" && " · " + saved.length}
          </button>
        ))}
        <span className="ml-auto text-xs text-slate-400">
          {demo ? "Mintakatalógus" : configured ? "TMDB" : "Seerr · TMDB"}
        </span>
      </div>
      {configured && ["movie", "tv"].includes(feed) && !q && (
        <FiltersBar
          key={feed}
          feed={feed}
          value={filters}
          change={(v) => {
            reset();
            filter(v);
          }}
        />
      )}
      {error && (
        <p role="alert" className="text-amber-200">
          {error}
        </p>
      )}
      {loading && feed !== "saved" ? (
        <p role="status">Keresés…</p>
      ) : !hero ? (
        <p className="rounded-2xl bg-slate-800 p-8 text-center text-slate-400">
          {feed === "saved" && !saved.length
            ? "A könyvjelzővel adhatsz címeket a listádhoz."
            : "Nincs találat."}
        </p>
      ) : (
        <>
          <div className="relative isolate flex min-h-64 items-end overflow-hidden rounded-3xl bg-slate-800">
            <Artwork card={hero} wide />
            <div className="absolute inset-0 bg-linear-to-r from-[#08101e] via-[#08101eb0] to-transparent" />
            <div className="relative w-full space-y-3 p-6 sm:w-2/3 lg:p-8">
              <div className="flex flex-wrap items-center gap-3 text-sm font-medium text-teal-200">
                {hero.id.startsWith("tv:") ? "Sorozat" : "Film"} · {hero.year}
                {hero.score && Number(hero.score) > 0 && (
                  <span className="text-amber-200">★ {hero.score}</span>
                )}
                {ids?.includes(hero.id) && <span>✓ Jellyfin</span>}
              </div>
              <h2 className="text-3xl font-bold tracking-tight text-white lg:text-4xl">
                {hero.title}
              </h2>
              <p
                className={
                  (detail ? "" : "line-clamp-3 ") +
                  "text-sm leading-relaxed text-slate-200"
                }
              >
                {hero.summary || "Nincs magyar leírás."}
              </p>
              <div className="flex flex-wrap gap-2">
                <button
                  className={button}
                  aria-pressed={marked(hero)}
                  onClick={() => toggle(hero)}
                >
                  {marked(hero) ? <FiCheck /> : <FiBookmark />}
                  {marked(hero) ? "Listámon" : "Listára"}
                </button>
                {!demo && (
                  <button
                    className={button}
                    onClick={async () => {
                      const r = await load({ trailer: hero.id });
                      tell(r.error || "");
                    }}
                  >
                    <FiPlay />
                    Előzetes
                  </button>
                )}
                {!detail && configured && (
                  <button className={button} onClick={() => open(hero)}>
                    Adatlap
                  </button>
                )}
                {detail && (
                  <button
                    className={button}
                    onClick={() => {
                      reset();
                    }}
                  >
                    <FiX />
                    Bezárás
                  </button>
                )}
              </div>
              {message && <p role="status">{message}</p>}
            </div>
            {!detail && rows.length > 1 && (
              <div className="absolute right-4 bottom-4 flex gap-2">
                {[-1, 1].map((n) => (
                  <button
                    key={n}
                    className="rounded-full bg-slate-950/75 p-2 hover:bg-teal-800"
                    aria-label={n === 1 ? "Következő" : "Előző"}
                    onClick={() => {
                      tell("");
                      focus((index + n + rows.length) % rows.length);
                    }}
                  >
                    {n === 1 ? <FiChevronRight /> : <FiChevronLeft />}
                  </button>
                ))}
              </div>
            )}
          </div>
          {detail && !configured && detail.id.startsWith("movie:") && (
            <Versions card={detail} owned={!!links?.[detail.id]} />
          )}
          {detail && configured && (
            <Details
              key={detail.id}
              card={detail}
              links={links}
              select={(c) => {
                open(c);
                tell("");
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
            />
          )}
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-[repeat(auto-fill,minmax(180px,1fr))]">
            {rows.map((c) => (
              <article key={c.id} className="relative min-w-0">
                <button
                  className="group w-full text-left"
                  onClick={() => {
                    open(c);
                    tell("");
                    window.scrollTo({ top: 0, behavior: "smooth" });
                  }}
                >
                  <div className="relative aspect-[2/3] overflow-hidden rounded-2xl bg-slate-800 transition group-hover:ring-2 group-hover:ring-teal-300">
                    <Artwork card={c} />
                    {ids?.includes(c.id) && (
                      <span className="absolute bottom-2 left-2 rounded-lg bg-slate-950/85 px-2 py-1 text-xs text-teal-200">
                        ✓ Jellyfin
                      </span>
                    )}
                  </div>
                  <p className="mt-2 truncate font-medium" title={c.title}>
                    {c.title}
                  </p>
                  <p className="text-xs text-slate-400">
                    {c.id.startsWith("tv:") ? "Sorozat" : "Film"} · {c.year}
                  </p>
                </button>
                <button
                  aria-pressed={marked(c)}
                  aria-label={"Könyvjelző – " + c.title}
                  onClick={() => toggle(c)}
                  className="absolute top-2 right-2 rounded-full bg-slate-950/80 p-2 aria-pressed:bg-teal-300 aria-pressed:text-slate-950"
                >
                  {marked(c) ? <FiCheck /> : <FiBookmark />}
                </button>
              </article>
            ))}
          </div>
        </>
      )}
      {!ids && (
        <p className="text-xs text-slate-400">
          A Jellyfin-könyvtár állapota nem érhető el.
        </p>
      )}
      <footer className="flex items-center gap-3 text-xs text-slate-400">
        <img width="48" src={logo} alt="TMDB" />
        <span>
          Forrás · This product uses the TMDB API but is not endorsed or
          certified by TMDB.
        </span>
      </footer>
    </section>
  );
}
