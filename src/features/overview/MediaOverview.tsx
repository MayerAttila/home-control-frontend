import { platform } from "../../platform";
import { useService } from "../../ServerState";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useState, useRef, type ReactNode } from "react";
import {
  FiCalendar,
  FiChevronRight,
  FiChevronLeft,
  FiDownload,
  FiPause,
  FiPlay,
  FiSquare,
  FiTv,
} from "react-icons/fi";
import { Details, Poster } from "../media/MediaLibrary";
import { request, button, type Film, type Reply } from "../media/library";
import { bytes, phase, type DownloadState } from "../downloads/Downloads";
import { useReleases } from "../calendar/Releases";
import type { Device } from "../../services/desktop";

type Open = (tab: number) => void;
const box = "min-w-0 rounded-2xl border border-white/10 bg-[#151f2f] p-4";
const muted = "text-sm text-slate-400";
function clock(t: number) {
  const n = Math.floor(t / 1e7);
  return [Math.floor(n / 3600), Math.floor(n / 60) % 60, n % 60]
    .slice(n >= 3600 ? 0 : 1)
    .map((v) => String(v).padStart(2, "0"))
    .join(":");
}
function Rail({
  title,
  items,
  choose,
  resume = false,
}: {
  title: string;
  items: Film[];
  choose: (f: Film) => void;
  resume?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  if (!items.length) return null;
  return (
    <section className="min-w-0">
      <header className="mb-3 flex items-center justify-between">
        <h2 className="text-lg font-semibold">{title}</h2>
        {items.length > 1 && (
          <div className="flex gap-1">
            {[-1, 1].map((n) => (
              <button
                key={n}
                className="rounded-lg bg-white/5 p-2 text-slate-300 hover:bg-white/10"
                aria-label={title + (n < 0 ? " előző" : " következő")}
                onClick={() =>
                  ref.current?.scrollBy({
                    left: n * ref.current.clientWidth * 0.85,
                    behavior: "smooth",
                  })
                }
              >
                {n < 0 ? <FiChevronLeft /> : <FiChevronRight />}
              </button>
            ))}
          </div>
        )}
      </header>
      <div
        ref={ref}
        className="flex snap-x gap-3 overflow-x-auto pb-1 [scrollbar-width:none]"
      >
        {items.map((f) => (
          <button
            key={f.id}
            onClick={() => choose(f)}
            className={
              "group shrink-0 snap-start text-left " +
              (resume
                ? "flex w-64 items-center gap-3 rounded-2xl border border-white/10 bg-[#151f2f] p-2.5 hover:border-teal-300/60"
                : "w-32")
            }
          >
            <div className={resume ? "w-14 shrink-0" : ""}>
              <Poster film={f} />
            </div>
            <div className={"min-w-0 " + (resume ? "flex-1" : "mt-2")}>
              <p
                title={f.series || f.title}
                className="truncate text-sm font-semibold group-hover:text-teal-200"
              >
                {f.series || f.title}
              </p>
              <p className="mt-1 truncate text-xs text-slate-400">
                {f.series
                  ? f.title
                  : [f.year, f.minutes ? f.minutes + " perc" : null]
                      .filter(Boolean)
                      .join(" · ")}
              </p>
              {resume && (
                <p className="mt-2 flex items-center gap-2 text-xs text-teal-300">
                  <FiPlay />
                  Folytatás · {clock(f.position)}
                </p>
              )}
            </div>
          </button>
        ))}
      </div>
    </section>
  );
}
type State = {
  current?: string;
  title?: string;
  position?: number;
  duration?: number;
  paused?: boolean;
  sessionId?: string;
  error?: string;
  waiting?: boolean;
};
function Playing({ device }: { device: Device }) {
  const [state, set] = useState<State>(),
    [error, warn] = useState(""),
    [busy, wait] = useState(false);
  const generation = useRef(0);
  useEffect(() => {
    let pending = false;
    const poll = async () => {
      if (document.hidden || pending) return;
      const token = generation.current;
      pending = true;
      const r: State = await request("nowPlaying", { ip: device.ip });
      pending = false;
      if (token === generation.current) set(r);
    };
    void poll();
    const id = setInterval(poll, 5000);
    return () => {
      generation.current++;
      clearInterval(id);
    };
  }, [device.ip]);
  if (!state?.current || !state.sessionId) return null;
  const position = state.position || 0,
    total = state.duration || 0;
  async function send(command: string) {
    const token = ++generation.current;
    wait(true);
    warn("");
    const r: State = await request("cast", {
      id: state?.current,
      sessionId: state?.sessionId,
      ip: device.ip,
      command,
    });
    if (token !== generation.current) return;
    if (r.error || r.waiting) warn(r.error || "A tévé kapcsolata megszakadt.");
    else
      set(
        command === "Stop" ? undefined : { ...state, paused: !state?.paused },
      );
    wait(false);
  }
  return (
    <div className={box + " flex flex-wrap items-center gap-3"}>
      <FiTv className="size-6 text-teal-300" />
      <div className="min-w-0 flex-1">
        <p className="truncate text-xs text-teal-200">
          {state.paused ? "Szünet" : "Most fut"} · {device.name}
        </p>
        <p className="truncate font-semibold">{state.title || "Jellyfin"}</p>
        {total > 0 && (
          <div className="mt-2 h-1 overflow-hidden rounded bg-white/10">
            <div
              className="h-full bg-teal-300"
              style={{ width: Math.min(100, (100 * position) / total) + "%" }}
            />
          </div>
        )}
      </div>
      <span className="text-xs tabular-nums text-slate-300">
        {clock(position)}
        {total > 0 ? " / " + clock(total) : ""}
      </span>
      <button
        className={button}
        disabled={busy}
        aria-label={state.paused ? "Folytatás a tévén" : "Szünet a tévén"}
        onClick={() => send("PlayPause")}
      >
        {state.paused ? <FiPlay /> : <FiPause />}
      </button>
      <button
        className={button}
        disabled={busy}
        aria-label="Leállítás a tévén"
        onClick={() => send("Stop")}
      >
        <FiSquare />
      </button>
      {error && <p role="alert">{error}</p>}
    </div>
  );
}
function Transfers({ data, open }: { data: DownloadState; open: Open }) {
  const rows = data.items
    .filter((i) => i.progress < 1 && !["Szünetel", "Hiba"].includes(phase(i)))
    .sort((a, b) => b.dlspeed - a.dlspeed);
  return (
    <section className={box}>
      <button
        onClick={() => open(3)}
        className="mb-3 flex w-full items-center gap-2 font-semibold hover:text-teal-200"
      >
        <FiDownload className="text-teal-300" />
        Letöltések {data.mode === "demo" ? "· Demó" : ""}
        <FiChevronRight className="ml-auto" />
      </button>
      {data.error || data.mode === "offline" || !rows.length ? (
        <button
          className={muted + " text-left hover:text-teal-200"}
          onClick={() => open(3)}
        >
          {data.error ||
            (data.mode === "offline"
              ? "Kapcsolódás a Jetsonhoz →"
              : "Nincs aktív letöltés.")}
        </button>
      ) : (
        <>
          <div className="mb-2 flex justify-between text-xs text-slate-400">
            <span>{rows.length} folyamatban</span>
            <span>{bytes(rows.reduce((v, i) => v + i.dlspeed, 0))}/s</span>
          </div>
          {rows.slice(0, 3).map((i) => (
            <button
              onClick={() => open(3)}
              key={i.hash}
              className="w-full py-2 text-sm"
            >
              <div className="flex gap-2">
                <span className="truncate">{i.name}</span>
                <span className="ml-auto text-teal-300">
                  {Math.floor(i.progress * 100)}%
                </span>
              </div>
              <div className="mt-2 h-1 overflow-hidden rounded bg-white/10">
                <div
                  className="h-full bg-teal-300"
                  style={{ width: i.progress * 100 + "%" }}
                />
              </div>
            </button>
          ))}
        </>
      )}
    </section>
  );
}
function Premieres({ open }: { open: Open }) {
  const {
    openSaved,
    events,
    today,
    note: problem,
    loading,
    count,
  } = useReleases();
  const rows = events
    .filter((e) => e.air && e.date >= today)
    .slice(0, 4)
    .map((e) => ({ ...e.air!, series: e.card.title, id: e.key }));
  const note =
    problem ||
    (loading
      ? "Betöltés…"
      : !count
        ? "Ments sorozatokat a Felfedezés oldalon →"
        : !rows.length
          ? "Még nincs bejelentett epizód."
          : "");
  return (
    <section className={box}>
      <button
        onClick={count ? openSaved : () => open(4)}
        className="mb-3 flex w-full items-center gap-2 font-semibold hover:text-teal-200"
      >
        <FiCalendar className="text-teal-300" />
        Közelgő epizódok
        <FiChevronRight className="ml-auto" />
      </button>
      {rows.map((e) => (
        <div key={e.id} className="flex items-center gap-3 py-1.5">
          <time className="w-16 shrink-0 rounded-xl bg-teal-300/10 p-2 text-center text-xs text-teal-200">
            {new Date(e.date + "T12:00:00").toLocaleDateString("hu-HU", {
              month: "short",
              day: "numeric",
            })}
          </time>
          <div className="min-w-0">
            <p className="truncate text-sm font-medium">{e.series}</p>
            <p className="truncate text-xs text-slate-400">
              S{e.season} E{e.episode} · {e.title}
            </p>
          </div>
        </div>
      ))}
      {note && (
        <button
          className={muted + " text-left hover:text-teal-200"}
          onClick={() => open(4)}
        >
          {note}
        </button>
      )}
    </section>
  );
}
export function MediaOverview({
  visible,
  device,
  downloads,
  open,
  children,
}: {
  visible: boolean;
  device?: Device;
  downloads: DownloadState;
  open: Open;
  children: ReactNode;
}) {
  const client = useQueryClient();
  const {
    data = {},
    refetch,
    error: problem,
  } = useService<Reply & { offline?: boolean }>("overview", visible, 90000);
  const [selected, show] = useState<Film>(),
    [error, warn] = useState("");
  useEffect(() => {
    if (!visible) return;
    let active = true;
    const refresh = () => void refetch();
    const unsub = platform.onProgress((status) => {
      if (status?.completed && !status.running)
        setTimeout(() => {
          if (active) void refresh();
        }, 12000);
    });
    window.addEventListener("player-closed", refresh);

    return () => {
      active = false;
      unsub();

      window.removeEventListener("player-closed", refresh);
    };
  }, [visible, refetch]);
  async function favorite(f: Film) {
    const r = await request("favorite", { id: f.id, favorite: !f.favorite });
    if (r.error) {
      warn(r.error);
      return;
    }
    const flip = (item: Film) =>
      item.id === f.id ? { ...item, favorite: !f.favorite } : item;
    client.setQueryData<Reply>(["library", "overview"], (prev = {}) => ({
      ...prev,
      items: prev.items?.map(flip),
      resume: prev.resume?.map(flip),
    }));
    show((current) => current && flip(current));
  }
  return (
    <>
      {visible && device && <Playing key={device.ip} device={device} />}
      <Rail
        title="Nézés folytatása"
        items={data.resume || []}
        choose={show}
        resume
      />
      {children}
      {visible && (
        <div className="grid gap-4 sm:grid-cols-2">
          <Transfers data={downloads} open={open} />
          <Premieres open={open} />
        </div>
      )}
      <Rail title="Legutóbb hozzáadva" items={data.items || []} choose={show} />
      {(problem?.message || data.offline || data.items?.length === 0) && (
        <button
          className={muted + " hover:text-teal-300"}
          onClick={() => open(2)}
        >
          {problem?.message ||
            (data.offline
              ? "Jellyfin-profil kapcsolása a Média oldalon →"
              : "Médiatár megnyitása →")}
        </button>
      )}
      {error && <p role="alert">{error}</p>}
      {selected && visible && (
        <Details
          film={selected}
          close={() => {
            show(undefined);
            warn("");
          }}
          favorite={favorite}
        />
      )}
    </>
  );
}
