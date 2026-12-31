import { api } from "../../platform";
import { useQuery } from "@tanstack/react-query";
import { ReleaseJobs } from "../releases/ReleaseJobs";
import { useEffect, useState, useRef } from "react";
import {
  FiExternalLink,
  FiArrowDown,
  FiArrowUp,
  FiPlus,
  FiPlay,
  FiPause,
  FiServer,
  FiFilm,
  FiMonitor,
  FiSearch,
  FiRefreshCw,
  FiLogOut,
} from "react-icons/fi";
import { TransferDetails, attention, type Details } from "./TransferDetails";
export type Item = Details & {
  hash: string;
  name: string;
  state: string;
  progress: number;
  size: number;
  dlspeed: number;
  upspeed: number;
  save_path: string;
};
type Reply = { error?: string; offline?: boolean; items?: Item[] };
declare global {
  interface Window {
    downloads: (action: string, input?: unknown) => Promise<Reply>;
  }
}
const samples: Item[] = [
  "Big Buck Bunny • 4K",
  "Sintel • 1080p",
  "Tears of Steel",
].map((name, i) => ({
  name,
  hash: String(i),
  state: ["downloading", "uploading", "stoppedDL"][i],
  progress: [0.64, 1, 0.28][i],
  size: [3800000000, 1500000000, 920000000][i],
  dlspeed: i === 0 ? 8200000 : 0,
  upspeed: i === 1 ? 950000 : 0,
  save_path: "/data/movies",
}));
export function bytes(n: number) {
  const i = Math.min(4, Math.floor(Math.log(Math.max(1, n)) / Math.log(1024)));
  return (
    (n / 1024 ** i).toLocaleString("hu-HU", { maximumFractionDigits: 1 }) +
    " " +
    ["B", "KiB", "MiB", "GiB", "TiB"][i]
  );
}
const paused = (i: Item) => /^(stopped|paused)/.test(i.state);
export const phase = (i: Item) =>
  paused(i)
    ? "Szünetel"
    : /error|missingFiles|unknown/.test(i.state)
      ? "Hiba"
      : i.state.startsWith("checking")
        ? "Ellenőrzés"
        : i.state.startsWith("queued")
          ? "Sorban"
          : i.state === "moving"
            ? "Áthelyezés"
            : i.progress >= 1
              ? "Seed"
              : i.state === "stalledDL"
                ? "Várakozás"
                : "Letöltés";
const primary =
  "inline-flex items-center justify-center gap-2 rounded-xl bg-teal-300 px-4 py-2.5 text-sm font-semibold text-slate-950 hover:bg-teal-200";
const field =
  "min-w-0 rounded-xl border border-white/10 bg-slate-950/50 px-3 py-2 text-sm focus:outline-teal-300";
export type DownloadState = {
  mode: "offline" | "demo" | "live";
  items: Item[];
  error: string;
};
export function Downloads({
  focus,
  page,
  visible,
  overview,
}: {
  focus: string;
  page: boolean;
  visible: boolean;
  overview: (state: DownloadState) => void;
}) {
  const [mode, setMode] = useState<"offline" | "demo" | "live">("offline");
  const [items, setItems] = useState<Item[]>([]);
  const [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [note, setNote] = useState("");
  const [filter, setFilter] = useState("Mind"),
    [query, setQuery] = useState("");
  const [adding, setAdding] = useState(false),
    [folder, setFolder] = useState("movies");
  const lock = useRef(false);
  const demo = mode === "demo";
  function reset() {
    setItems([]);
    setMode("offline");
    setQuery("");
    setFilter("Mind");
    setAdding(false);
    setNote("");
    setError("");
  }
  async function run(...args: import("../../api/contracts").TransferRequest) {
    const [action] = args;
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    try {
      let r = await api.transfers(...args);
      if (!r.error && !r.offline && !r.items) {
        if (action === "add") {
          setAdding(false);
          setNote("A szerver visszaigazolta a letöltést.");
          setFilter("Mind");
          setQuery("");
        }
        r = await api.transfers("list");
      }
      if (action === "add" && r.error) {
        const check = await api.transfers("list");
        if (check.items) setItems(check.items);
        setAdding(false);
        setNote(r.error);
      }
      if (r.offline) reset();
      setError(r.error || "");
      if (r.items) {
        setMode("live");
        setItems(r.items);
      }
    } catch {
      setError("A letöltéskezelő nem elérhető. Indítsd újra az alkalmazást.");
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  const transfers = useQuery({
    queryKey: ["transfers"],
    enabled: !busy && !demo,
    queryFn: async () => {
      const r = await api.transfers("list");
      if (r.error) throw Error(r.error);
      return r;
    },
    refetchInterval: (q) =>
      q.state.data?.offline ? false : visible ? 5000 : 30000,
    refetchIntervalInBackground: true,
    staleTime: 0,
  });
  useEffect(() => {
    if (demo || busy) return;
    if (transfers.error) {
      setError(transfers.error.message);
      return;
    }
    const r = transfers.data;
    if (r?.items) {
      setItems(r.items);
      setMode("live");
      setError("");
    }
    if (r?.offline) setMode("offline");
  }, [transfers.dataUpdatedAt, transfers.error, demo]);
  useEffect(() => {
    overview({ mode, items, error });
  }, [mode, items, error, overview]);
  const matched = items.some((i) => i.hash === focus);
  useEffect(() => {
    if (page && matched) {
      setFilter("Mind");
      setQuery("");
      const frame = requestAnimationFrame(() =>
        document
          .getElementById("transfer-" + focus)
          ?.scrollIntoView({ block: "center" }),
      );
      return () => cancelAnimationFrame(frame);
    }
  }, [focus, page, matched]);
  const rows = items.filter(
    (i) =>
      (filter === "Mind" ||
        phase(i) === filter ||
        (filter === "Nézhető" && i.flow?.stage === "ready") ||
        (filter === "Feldolgozás" &&
          ["processing", "scanning"].includes(i.flow?.stage || "")) ||
        (filter === "Hiba" && attention(i))) &&
      i.name.toLowerCase().includes(query.trim().toLowerCase()),
  );
  return (
    <section className="space-y-5">
      <header className="flex flex-wrap items-center justify-between gap-3 md:min-h-11">
        <div>
          <h1 className="text-2xl font-semibold">Letöltések</h1>
          <p className="mt-1 flex items-center gap-2 text-sm text-slate-400">
            <span
              className={
                "size-2 rounded-full " +
                (demo
                  ? "bg-amber-300"
                  : mode === "live" && !error
                    ? "bg-teal-300"
                    : "bg-slate-500")
              }
            />
            Jetson ·{" "}
            {demo
              ? "Demóadatok"
              : mode === "offline"
                ? "Nincs kapcsolat"
                : error
                  ? "Frissítési hiba"
                  : "qBittorrent"}
          </p>
        </div>
        {transfers.data?.seerr && !demo && (
          <button
            className="flex items-center gap-2 rounded-xl border border-teal-300/30 px-4 py-2 text-sm text-teal-300 hover:bg-teal-300/10"
            disabled={busy}
            onClick={() => run("seerr")}
          >
            <FiExternalLink />
            Seerr megnyitása
          </button>
        )}
        {mode !== "offline" && (
          <div className="flex items-center gap-4">
            {!demo && (
              <button
                aria-label="Frissítés"
                disabled={busy}
                onClick={() => run("list")}
              >
                <FiRefreshCw />
              </button>
            )}
            <button
              disabled={busy}
              onClick={reset}
              className="flex items-center gap-2 text-sm text-slate-300"
            >
              <FiLogOut />
              {demo ? "Demó bezárása" : "Lista bezárása"}
            </button>
            <button className={primary} onClick={() => setAdding(!adding)}>
              <FiPlus />
              Új letöltés
            </button>
          </div>
        )}
      </header>
      <ReleaseJobs focus={focus} visible={page} transfers={items} />
      {error && (
        <p role="alert" className="text-rose-300">
          {error}
        </p>
      )}
      {mode === "offline" ? (
        <form
          className="mx-auto mt-12 max-w-sm space-y-4 rounded-2xl border border-white/10 bg-slate-800/60 p-6"
          onSubmit={(e) => {
            e.preventDefault();
            void run("connect");
          }}
        >
          <FiServer className="size-11 rounded-xl bg-teal-300/10 p-2.5 text-teal-300" />
          <h2 className="text-lg font-semibold">Kapcsolódás a Jetsonhoz</h2>
          <p className="text-sm text-slate-400">
            A letöltéseket a Home Control API kezeli. Csatlakozz a szerverhez,
            vagy próbáld ki a demót.
          </p>
          <button className={primary + " w-full"} disabled={busy}>
            Kapcsolódás
          </button>
          <button
            type="button"
            disabled={busy}
            className="w-full text-sm text-teal-300"
            onClick={() => {
              reset();
              setMode("demo");
              setItems(samples);
            }}
          >
            Kipróbálás demóadatokkal
          </button>
        </form>
      ) : (
        <>
          {adding && (
            <form
              className="flex flex-wrap items-center gap-3 rounded-2xl bg-slate-800 p-4"
              onSubmit={async (e) => {
                e.preventDefault();
                const file = new FormData(e.currentTarget).get("torrent");
                if (
                  !(file instanceof File) ||
                  !file.name.toLowerCase().endsWith(".torrent") ||
                  !file.size ||
                  file.size > 10485760
                ) {
                  setError("Válassz legfeljebb 10 MiB méretű .torrent fájlt.");
                  return;
                }
                setError("");
                setNote("");
                if (demo) {
                  setItems([
                    {
                      hash: crypto.randomUUID(),
                      name: file.name,
                      state: "queuedDL",
                      progress: 0,
                      size: 0,
                      dlspeed: 0,
                      upspeed: 0,
                      save_path: "/data/" + folder,
                    },
                    ...items,
                  ]);
                  setAdding(false);
                  setFilter("Mind");
                  setQuery("");
                  return;
                }
                try {
                  await run("add", { folder, bytes: await file.arrayBuffer() });
                } catch {
                  setError("A fájl nem olvasható.");
                }
              }}
            >
              <input
                className="min-w-0 flex-1 basis-52 text-sm file:mr-3 file:rounded-lg file:bg-slate-700 file:p-2"
                aria-label="Torrentfájl"
                required
                type="file"
                name="torrent"
                accept=".torrent"
              />
              <select
                aria-label="Célmappa"
                className={field}
                value={folder}
                onChange={(e) => setFolder(e.target.value)}
              >
                <option value="movies">Filmek</option>
                <option value="series">Sorozatok</option>
              </select>
              <button disabled={busy} className={primary}>
                {demo ? "Próba hozzáadása" : "Küldés a Jetsonra"}
              </button>
            </form>
          )}
          {note && <p role="status">{note}</p>}
          <div className="flex flex-wrap gap-5 rounded-2xl border border-white/10 bg-slate-800/60 p-4 font-medium tabular-nums">
            <span className="mr-auto">{items.length} torrent</span>
            <span className="flex items-center gap-2 text-teal-300">
              <FiArrowDown />
              {bytes(items.reduce((s, i) => s + i.dlspeed, 0))}/s
            </span>
            <span className="flex items-center gap-2 text-sky-300">
              <FiArrowUp />
              {bytes(items.reduce((s, i) => s + i.upspeed, 0))}/s
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-1">
            {[
              "Mind",
              "Letöltés",
              "Feldolgozás",
              "Nézhető",
              "Seed",
              "Szünetel",
              "Hiba",
            ].map((t) => (
              <button
                key={t}
                aria-pressed={filter === t}
                className="rounded-lg px-3 py-2 text-sm text-slate-400 aria-pressed:bg-teal-300/10 aria-pressed:text-teal-300"
                onClick={() => setFilter(t)}
              >
                {t}
              </button>
            ))}
            <label className="ml-auto flex items-center gap-2 text-slate-400">
              <FiSearch />
              <input
                className={field + " w-36"}
                type="search"
                placeholder="Keresés"
                aria-label="Keresés"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </label>
          </div>
          <div className="divide-y divide-white/10 rounded-2xl border border-white/10 bg-slate-800/40 px-4">
            {!rows.length && (
              <p className="p-8 text-center text-slate-400">
                {items.length ? "Nincs találat" : "Még nincs letöltés."}
              </p>
            )}
            {rows.map((i) => {
              const folder = i.save_path.replace(
                  "/data/downloads/home-control/",
                  "/data/",
                ),
                series = folder.startsWith("/data/series"),
                Icon = series ? FiMonitor : FiFilm;
              return (
                <article
                  id={"transfer-" + i.hash}
                  key={i.hash}
                  className="flex items-center gap-4 py-5"
                >
                  <Icon className="hidden size-10 shrink-0 rounded-xl bg-slate-800 p-2.5 text-slate-300 sm:block" />
                  <div className="min-w-0 flex-1">
                    <div className="flex justify-between gap-2">
                      <strong className="truncate font-medium" title={i.name}>
                        {i.name}
                      </strong>
                      <span className="text-sm">
                        {Math.floor(i.progress * 100)}%
                      </span>
                    </div>
                    <div className="my-2.5 h-1.5 overflow-hidden rounded-full bg-slate-700">
                      <div
                        style={{ width: i.progress * 100 + "%" }}
                        className={
                          "h-full rounded-full " +
                          (paused(i)
                            ? "bg-slate-400"
                            : i.progress === 1
                              ? "bg-sky-300"
                              : "bg-teal-300")
                        }
                      />
                    </div>
                    <div className="flex flex-wrap gap-2 text-xs text-slate-400">
                      <span className="text-slate-200">{phase(i)}</span>·{" "}
                      {series
                        ? "Sorozatok"
                        : folder.startsWith("/data/movies")
                          ? "Filmek"
                          : i.save_path}{" "}
                      · {bytes(i.size)}
                      <span className="ml-auto">
                        ↓ {bytes(i.dlspeed)}/s　↑ {bytes(i.upspeed)}/s
                      </span>
                    </div>
                    <TransferDetails
                      item={i}
                      format={bytes}
                      refresh={() => void transfers.refetch()}
                    />
                  </div>
                  <button
                    className="rounded-xl bg-slate-700/60 p-3 hover:bg-slate-700"
                    disabled={busy}
                    aria-label={
                      (paused(i) ? "Folytatás " : "Szüneteltetés ") + i.name
                    }
                    onClick={() =>
                      demo
                        ? setItems(
                            items.map((x) =>
                              x === i
                                ? {
                                    ...i,
                                    state: paused(i) ? "running" : "stoppedDL",
                                    dlspeed: 0,
                                    upspeed: 0,
                                  }
                                : x,
                            ),
                          )
                        : run(paused(i) ? "start" : "stop", { hash: i.hash })
                    }
                  >
                    {paused(i) ? <FiPlay /> : <FiPause />}
                  </button>
                </article>
              );
            })}
          </div>
          {demo && (
            <p className="text-center text-xs text-amber-200">
              Offline demó · A fájlok a gépen maradnak, letöltés nem indul.
            </p>
          )}
        </>
      )}
    </section>
  );
}
