import { right, account } from "../../Identity";
import { PlayButtons } from "./Playback";
import { useEffect, useRef, useState } from "react";
import {
  FiHeart,
  FiFilm,
  FiRefreshCw,
  FiX,
  FiExternalLink,
  FiLogOut,
} from "react-icons/fi";
import { Avatar, Profiles, QuickConnectLink, type Profile } from "./Profiles";
import { Storage } from "./Storage";
import { request, button, input, type Film, type Reply } from "./library";

export function Poster({ film }: { film: Film }) {
  const ref = useRef<HTMLDivElement>(null);
  const [src, set] = useState("");
  useEffect(() => {
    set("");
    if (!film.poster || !ref.current) return;
    let valid = true;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      void request("poster", { id: film.poster }).then((r) => {
        if (valid) set(r.image || "");
      });
    });
    observer.observe(ref.current);
    return () => {
      valid = false;
      observer.disconnect();
    };
  }, [film.poster]);
  return (
    <div
      ref={ref}
      className="relative grid aspect-[2/3] w-full place-items-center overflow-hidden rounded-xl bg-gradient-to-br from-slate-700 to-slate-900"
    >
      {src ? (
        <img className="size-full object-cover" alt="" src={src} />
      ) : (
        <FiFilm className="size-8 text-slate-400" />
      )}
      {film.progress > 0 && (
        <div className="absolute inset-x-0 bottom-0 h-1 bg-black/50">
          <div
            className="h-full bg-teal-300"
            style={{ width: Math.min(film.progress, 100) + "%" }}
          />
        </div>
      )}
    </div>
  );
}
export function Details({
  film,
  close,
  favorite,
}: {
  film: Film;
  close: () => void;
  favorite: (f: Film) => void;
}) {
  const [episodes, set] = useState<Reply>();
  const [error, warn] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = dialog.current!;
    d.showModal();
    if (film.type === "Series")
      void request("episodes", { id: film.id }).then(set);
    return () => d.close();
  }, [film.id]);
  async function open(action: "trailer" | "web") {
    const r = await request(action, {
      id: film.id,
      url: film.trailer,
    });
    warn(r.error || "");
  }
  return (
    <dialog
      ref={dialog}
      onCancel={close}
      className="movie-sheet m-auto max-h-[88vh] w-[min(90vw,760px)] overflow-auto rounded-3xl border border-white/10 bg-[#151f2f] p-5 text-slate-100 backdrop:bg-black/70"
    >
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="text-xl font-semibold">{film.title}</h2>
        <button className={button} onClick={close} aria-label="Bezárás">
          <FiX />
        </button>
      </div>

      <div className="my-4 flex gap-5">
        {
          <div className="hidden w-36 shrink-0 sm:block">
            <Poster film={film} />
          </div>
        }
        <div className="space-y-3">
          <div className="text-sm text-teal-200">
            {[
              film.year,
              film.minutes ? film.minutes + " perc" : null,
              film.rating ? "★ " + film.rating.toFixed(1) : null,
              ...film.genres,
            ]
              .filter(Boolean)
              .join(" · ")}
          </div>
          <p className="text-sm leading-relaxed text-slate-300">
            {film.overview || "Nincs elérhető leírás."}
          </p>
          <div className="flex flex-wrap gap-2">
            {film.type !== "Series" && <PlayButtons id={film.id} />}
            {film.trailer && (
              <button className={button} onClick={() => open("trailer")}>
                Előzetes
              </button>
            )}
            <button className={button} onClick={() => open("web")}>
              <FiExternalLink />
              Jellyfin
            </button>
            <button
              className={button}
              aria-label="Kedvenc"
              disabled={right(2) < 2}
              aria-pressed={film.favorite}
              onClick={() => favorite(film)}
            >
              <FiHeart />
            </button>
          </div>
          {error && <p role="alert">{error}</p>}
        </div>
      </div>
      {film.type === "Series" && (
        <div className="grid gap-2">
          {!episodes
            ? "Epizódok betöltése…"
            : episodes.error ||
              (!episodes.items?.length
                ? "Nincs elérhető epizód."
                : episodes.items.map((e) => (
                    <div
                      key={e.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-800 p-3"
                    >
                      <span>
                        {e.title} {e.position > 0 ? "· Folytatás" : ""}
                      </span>
                      <PlayButtons compact id={e.id} />
                    </div>
                  )))}
        </div>
      )}
    </dialog>
  );
}
const tabs = ["Kezdőlap", "Filmek", "Sorozatok", "Kedvencek"];
export function Library({ visible }: { visible: boolean }) {
  const [profiles, listProfiles] = useState<Profile[]>([]);
  const [active, selectActive] = useState<string>();
  const [managed, setManaged] = useState(true);
  const [picking, pick] = useState(false);
  function changed() {
    window.dispatchEvent(new Event("jellyfin-profile"));
  }
  function closePicker() {
    if (code) void request("cancelLogin");
    connect("");
    pick(false);
    say("");
  }
  async function choose(id: string) {
    if (id === active) return closePicker();
    wait(true);
    const r = await request("selectProfile", { id });
    wait(false);
    if (r.error) return say(r.error);
    changed();
  }
  const [name, user] = useState("");
  const [code, connect] = useState("");
  const [error, say] = useState("");
  const [loading, wait] = useState(false);
  const [items, set] = useState<Film[]>([]);
  const [resume, keep] = useState<Film[]>([]);
  const [selected, show] = useState<Film>();
  const [query, search] = useState("");
  const [category, filter] = useState("");
  const [tab, go] = useState(0);
  const [limit, more] = useState(24);
  const [revision, reload] = useState(0);
  const update = () => reload((i) => i + 1);
  useEffect(() => {
    if (visible)
      void request("profile").then((r) => {
        listProfiles(r.profiles || []);
        selectActive(r.active);
        setManaged(!!r.managed);
        user(r.name || "");
        say(r.error || "");
      });
  }, [visible, revision]);
  useEffect(() => {
    if (!code) return;
    let valid = true,
      polling = false;
    const timer = setInterval(async () => {
      if (polling) return;
      polling = true;
      const r = await request("check");
      polling = false;
      if (!valid) return;
      if (r.name) {
        changed();
        connect("");
        say("");
      }
      if (r.error) {
        say(r.error);
        connect("");
      }
    }, 2500);
    const timeout = setTimeout(() => {
      connect("");
      say("A kód lejárt. Kérj újat.");
    }, 180000);
    return () => {
      valid = false;
      clearInterval(timer);
      clearTimeout(timeout);
    };
  }, [code]);
  useEffect(() => {
    if (!name || !visible) {
      wait(false);
      return;
    }
    let valid = true;
    wait(true);
    void request("browse").then((r) => {
      if (valid) {
        set(r.items || []);
        keep(r.resume || []);
        say(r.error || "");
        wait(false);
      }
    });
    return () => {
      valid = false;
    };
  }, [name, visible, revision]);
  async function login() {
    wait(true);
    say("");
    const r = await request("login");
    connect(r.code || "");
    say(r.error || "");
    wait(false);
  }
  async function logout() {
    const result = await request("logout");
    if (result.error) return say(result.error);
    changed();
    user("");
    set([]);
    keep([]);
    say("");
    show(undefined);
    wait(false);
  }
  async function favorite(f: Film) {
    const r = await request("favorite", { id: f.id, favorite: !f.favorite });
    if (r.error) {
      say(r.error);
      return;
    }
    const flip = (i: Film) =>
      i.id === f.id ? { ...i, favorite: !f.favorite } : i;
    set((prev) => prev.map(flip));
    keep((prev) => prev.map(flip));
    show((i) => i && flip(i));
  }
  const genres = Array.from(new Set(items.flatMap((i) => i.genres))).sort(
    (a, b) => a.localeCompare(b, "hu"),
  );
  const results = items.filter(
    (i) =>
      (tab === 0 ||
        (tab === 1 && i.type === "Movie") ||
        (tab === 2 && i.type === "Series") ||
        (tab === 3 && i.favorite)) &&
      (!category || i.genres.includes(category)) &&
      i.title
        .toLocaleLowerCase("hu")
        .includes(query.trim().toLocaleLowerCase("hu")),
  );
  function grid(list: Film[]) {
    return (
      <div className="grid grid-cols-[repeat(auto-fill,minmax(125px,1fr))] gap-4 xl:grid-cols-[repeat(auto-fill,minmax(165px,1fr))]">
        {list.map((i) => (
          <article key={i.id} className="relative min-w-0">
            <button
              className="block w-full text-left hover:text-teal-200"
              onClick={() => show(i)}
            >
              <Poster film={i} />
              <strong className="mt-2 block truncate text-sm" title={i.title}>
                {i.title}
              </strong>
              <span className="block truncate text-xs text-slate-400">
                {i.series ||
                  [i.year, i.type === "Series" ? "Sorozat" : "Film"]
                    .filter(Boolean)
                    .join(" · ")}
              </span>
            </button>
            <button
              disabled={right(2) < 2}
              aria-pressed={i.favorite}
              aria-label={i.title + " kedvenc"}
              className="absolute right-2 top-2 rounded-full bg-black/70 p-2 text-white aria-pressed:text-rose-400"
              onClick={() => favorite(i)}
            >
              <FiHeart className={i.favorite ? "fill-current" : ""} />
            </button>
          </article>
        ))}
      </div>
    );
  }
  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-center justify-between gap-2 md:min-h-11">
        <h1 className="text-2xl font-semibold">Médiatár</h1>
        {name && (
          <div className="flex items-center gap-2 text-sm text-slate-300">
            <button
              className={button}
              disabled={!!account()}
              aria-label="Profilváltás"
              onClick={() => pick(true)}
            >
              <Avatar small profile={{ id: active || "", name }} />
              {name}
            </button>
            <button
              aria-label="Médiatár frissítése"
              className={button}
              onClick={update}
            >
              <FiRefreshCw className={loading ? "animate-spin" : ""} />
            </button>
            <button
              hidden={!!account()}
              aria-label="Kijelentkezés"
              className={button}
              onClick={logout}
            >
              <FiLogOut />
            </button>
          </div>
        )}
      </header>
      {right(2) === 2 && (!managed || !!name) && !picking && (
        <Storage
          visible={visible}
          refresh={() => {
            update();
            setTimeout(update, 8000);
            setTimeout(update, 25000);
          }}
        />
      )}
      {error && (
        <p role="alert" className="text-amber-200">
          {error}
        </p>
      )}
      {picking || (!name && profiles.length > 0) ? (
        <Profiles
          profiles={profiles}
          active={active}
          busy={loading}
          code={code}
          choose={choose}
          close={closePicker}
          add={login}
        />
      ) : !name ? (
        <section className="space-y-3 rounded-2xl bg-slate-800 p-5">
          <h2 className="font-semibold">Jellyfin csatlakoztatása</h2>
          {code ? (
            <>
              <p>
                A Jellyfin webes felületén a profilod alatt válaszd a
                Gyorskapcsolat (Quick Connect) menüt, és add meg a kódot.
              </p>
              <div className="text-3xl font-semibold tracking-widest text-teal-200">
                {code}
              </div>
              <QuickConnectLink />
              <button className={button} onClick={closePicker}>
                Mégse
              </button>
            </>
          ) : (
            <>
              <p className="text-sm text-slate-300">
                Csatlakoztasd a profilodat a filmekhez, sorozatokhoz és
                kedvencekhez.
              </p>
              <button className={button} disabled={loading} onClick={login}>
                Kapcsolódás kóddal
              </button>
            </>
          )}
        </section>
      ) : (
        <>
          <div className="flex flex-wrap gap-2">
            {tabs.map((t, i) => (
              <button
                className={button}
                key={t}
                aria-pressed={tab === i}
                onClick={() => {
                  go(i);
                  more(24);
                }}
              >
                {t}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap gap-2">
            <input
              className={input + " flex-1"}
              type="search"
              aria-label="Keresés a médiatárban"
              placeholder="Film vagy sorozat keresése"
              value={query}
              onChange={(e) => {
                search(e.target.value);
                more(24);
              }}
            />
            <select
              aria-label="Műfaj"
              className={input}
              value={category}
              onChange={(e) => {
                filter(e.target.value);
                more(24);
              }}
            >
              <option value="">Minden műfaj</option>
              {genres.map((g) => (
                <option key={g}>{g}</option>
              ))}
            </select>
          </div>
          {!tab && !query && !category && resume.length > 0 && (
            <>
              <h2 className="text-lg font-semibold">Lejátszás folytatása</h2>
              {grid(resume)}
            </>
          )}
          <h2 className="text-lg font-semibold">
            {tab
              ? tabs[tab]
              : query || category
                ? "Találatok"
                : "Legutóbb hozzáadva"}{" "}
            · {results.length}
          </h2>
          {grid(results.slice(0, limit))}
          {results.length > limit && (
            <button className={button} onClick={() => more(limit + 24)}>
              Továbbiak
            </button>
          )}
          {!results.length && !error && (
            <p className="text-sm text-slate-400">
              {loading
                ? "Betöltés…"
                : !items.length
                  ? "A médiatár üres. Az Importálás gombbal adhatsz hozzá fájlokat."
                  : "Nincs találat."}
            </p>
          )}
          {selected && (
            <Details
              film={selected}
              close={() => {
                show(undefined);
                update();
              }}
              favorite={favorite}
            />
          )}
        </>
      )}
    </div>
  );
}
