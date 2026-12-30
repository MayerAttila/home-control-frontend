import { api } from "../../platform";
import { videoBase } from "../../platform";
import {
  createContext,
  useContext,
  useState,
  useRef,
  useEffect,
  type ReactNode,
} from "react";
import { FiPlay, FiTv, FiX, FiPause, FiSquare } from "react-icons/fi";
import { request, button, input, type Film } from "./library";
import { type Device } from "../../services/desktop";
type Track = {
  index: number;
  type: string;
  label: string;
  text: boolean;
  codec?: string;
  default: boolean;
};
type Video = Film & {
  tracks: Track[];
  source: string;
  seriesId?: string;
  episode?: number;
  season?: number;
};
type ResponseData = {
  film?: Video;
  error?: string;
  vtt?: string;
  playing?: boolean;
  waiting?: boolean;
  position?: number;
  duration?: number;
  sessionId?: string;
  paused?: boolean;
  current?: string;
};
type Options = { audio: number; subtitle: number; restart: boolean };
const defaults = { audio: -1, subtitle: -2, restart: false };
type Start = (film: Video, tv: boolean, options: Options) => void;
const Playback = createContext<Start>(() => {});
function stamp(t: number) {
  const s = Math.floor(t / 1e7);
  return [Math.floor(s / 3600), Math.floor(s / 60) % 60, s % 60]
    .slice(s >= 3600 ? 0 : 1)
    .map((n) => String(n).padStart(2, "0"))
    .join(":");
}
export function CastButton({ id }: { id: string }) {
  const start = useContext(Playback);
  const [busy, wait] = useState(false);
  const [error, warn] = useState("");
  const active = useRef(true);
  useEffect(() => {
    active.current = true;
    return () => {
      active.current = false;
    };
  }, []);
  async function cast() {
    wait(true);
    warn("");
    try {
      const result: ResponseData = await request("playItem", { id });
      if (!active.current) return;
      if (result.film?.id === id) start(result.film, true, defaults);
      else warn(result.error || "Ez a videó nem érhető el az aktív profilban.");
    } finally {
      wait(false);
    }
  }
  return (
    <>
      <button
        disabled={busy}
        className={
          button + " !bg-teal-300/10 !text-teal-200 hover:!bg-teal-300/20"
        }
        onClick={cast}
      >
        <FiTv />
        {busy ? "Betöltés…" : "Lejátszás a tévén"}
      </button>
      {error && (
        <span role="alert" className="text-amber-200">
          {error}
        </span>
      )}
    </>
  );
}

export function PlayButtons({
  id,
  compact = false,
}: {
  id: string;
  compact?: boolean;
}) {
  const start = useContext(Playback);
  const [film, set] = useState<Video>(),
    [error, warn] = useState(""),
    [options, choose] = useState(defaults),
    [expanded, expand] = useState(!compact);
  useEffect(() => {
    if (!expanded) return;
    let active = true;
    set(undefined);
    warn("");
    choose(defaults);
    const refresh = () =>
      request("playItem", { id }).then((r: ResponseData) => {
        if (active) {
          set(r.film);
          warn(r.error || "");
        }
      });
    void refresh();
    window.addEventListener("player-closed", refresh);
    return () => {
      window.removeEventListener("player-closed", refresh);
      active = false;
    };
  }, [id, expanded]);
  if (!expanded)
    return (
      <button className={button} onClick={() => expand(true)}>
        <FiPlay />
        Lejátszás
      </button>
    );
  if (!film || film.id !== id)
    return (
      <span className="text-sm text-slate-400">
        {error || "Lejátszás betöltése…"}
      </span>
    );
  const update = (change: Partial<Options>) =>
    choose({ ...options, ...change });
  return (
    <div className="flex w-full flex-wrap items-center gap-2">
      {film.position > 0 && (
        <select
          className={input}
          aria-label="Kezdés"
          value={options.restart ? "start" : "resume"}
          onChange={(e) => update({ restart: e.target.value === "start" })}
        >
          <option value="resume">Folytatás · {stamp(film.position)}</option>
          <option value="start">Az elejétől</option>
        </select>
      )}
      <button
        className={button + " !bg-teal-300 !text-slate-950"}
        onClick={() => start(film, false, options)}
      >
        <FiPlay />
        PC-n
      </button>
      <button className={button} onClick={() => start(film, true, options)}>
        <FiTv />
        Tévén
      </button>
      {film.tracks.length > 0 && (
        <details className="w-full text-sm">
          <summary className="cursor-pointer py-1 text-slate-300">
            Hangsáv és felirat
          </summary>
          <div className="flex flex-wrap gap-2">
            <select
              className={input + " max-w-full"}
              aria-label="Hangsáv"
              value={options.audio}
              onChange={(e) => update({ audio: +e.target.value })}
            >
              <option value={-1}>Alapértelmezett hang</option>
              {film.tracks
                .filter((t) => t.type === "Audio")
                .map((t) => (
                  <option key={t.index} value={t.index}>
                    {t.label}
                  </option>
                ))}
            </select>
            <select
              className={input + " max-w-full"}
              aria-label="Felirat"
              value={options.subtitle}
              onChange={(e) => update({ subtitle: +e.target.value })}
            >
              <option value={-2}>Alapértelmezett felirat</option>
              <option value={-1}>Felirat nélkül</option>
              {film.tracks
                .filter((t) => t.type === "Subtitle")
                .map((t) => (
                  <option key={t.index} value={t.index}>
                    {t.label}
                    {t.text ? "" : " · csak tévén"}
                  </option>
                ))}
            </select>
          </div>
        </details>
      )}
    </div>
  );
}
function Player({
  film,
  audio,
  subtitle,
  done,
}: {
  film: Video;
  audio: number;
  subtitle: number;
  done: () => void;
}) {
  const audios = film.tracks.filter((t) => t.type === "Audio");
  const preferred = audios.find((t) => t.default) || audios[0];
  if (
    audio < 0 &&
    preferred &&
    /^(ac3|eac3|dts|dca|truehd|wmav2)$/i.test(preferred.codec || "")
  )
    audio = preferred.index;
  const remux = audio >= 0;
  const offset = remux ? film.position : 0;
  const [caption, setCaption] = useState(""),
    [error, warn] = useState("");
  useEffect(() => {
    if (subtitle < 0) return;
    let valid = true,
      url = "";
    request("subtitle", {
      id: film.id,
      source: film.source,
      index: subtitle,
    }).then((r: ResponseData) => {
      if (!valid) return;
      if (!r.vtt) {
        warn(r.error || "A felirat nem érhető el.");
        return;
      }
      // Jellyfin returns times relative to the beginning of the file.
      const text = offset
        ? r.vtt.replace(
            /(\d{2,}):(\d\d):(\d\d)\.(\d{3})/g,
            (_, h, m, s, ms) => {
              const t = Math.max(
                0,
                ((+h * 60 + +m) * 60 + +s) * 1000 +
                  +ms -
                  Math.floor(offset / 10000),
              );
              return new Date(t).toISOString().slice(11, 23);
            },
          )
        : r.vtt;
      url = URL.createObjectURL(new Blob([text], { type: "text/vtt" }));
      setCaption(url);
    });
    return () => {
      valid = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [film.id, subtitle, offset]);
  const [failed, fail] = useState(false);
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    let started = false;
    function report(phase: string) {
      if (!video || !started) return;
      void request("progress", {
        id: film.id,
        phase,
        position: offset + Math.floor(video.currentTime * 1e7),
        paused: video.paused,
        remux,
      });
    }
    function start() {
      if (!started) {
        started = true;
        report("start");
      }
    }
    function pause() {
      report("progress");
    }
    function stop() {
      report("stop");
      started = false;
    }
    video.addEventListener("playing", start);
    video.addEventListener("pause", pause);
    video.addEventListener("ended", stop);
    const timer = setInterval(() => {
      if (!video.paused) report("progress");
    }, 10000);
    return () => {
      clearInterval(timer);
      stop();
      video.removeEventListener("playing", start);
      video.removeEventListener("pause", pause);
      video.removeEventListener("ended", stop);
    };
  }, [film.id]);
  return (
    <div>
      {error && <p role="alert">{error}</p>}
      {failed ? (
        <p className="rounded-xl bg-slate-800 p-4 text-amber-200">
          Ez a formátum itt nem játszható le. Nyisd meg a Jellyfinben.
        </p>
      ) : (
        <video
          ref={ref}
          className="max-h-[55vh] w-full rounded-xl bg-black"
          src={
            videoBase +
            film.id +
            (remux
              ? "?audio=" +
                audio +
                "&source=" +
                film.source +
                "&ticks=" +
                offset
              : "")
          }
          onEnded={done}
          controls
          autoPlay
          onError={() => fail(true)}
          onLoadedMetadata={(e) => {
            if (!remux && film.position)
              e.currentTarget.currentTime = film.position / 1e7;
          }}
        >
          {caption && (
            <track kind="subtitles" label="Felirat" src={caption} default />
          )}
        </video>
      )}
    </div>
  );
}
type Job = { film: Video; tv: boolean; options: Options; device?: Device };
async function following(film: Video) {
  if (!film.seriesId || film.type !== "Episode") return;
  const r = await request("episodes", { id: film.seriesId });
  const list = r.items as Video[] | undefined;
  const i = list?.findIndex((x) => x.id === film.id) ?? -1;
  if (i < 0 || !list) return;
  const next = list[i + 1];
  if (
    !next ||
    !(
      (next.season === film.season &&
        next.episode === (film.episode ?? 0) + 1) ||
      (next.season === (film.season ?? 0) + 1 && next.episode === 1)
    )
  )
    return;
  return next.id;
}
function Cast({ job, close }: { job: Job; close: () => void }) {
  const { device, options, film } = job;
  const [status, set] = useState<ResponseData>(),
    [message, tell] = useState("A tévé és a Jellyfin indítása…"),
    [error, warn] = useState("");
  const [sent, mark] = useState(false);
  const [attempt, retry] = useState(0);
  const sid = useRef(""),
    current = useRef(film.id);
  const call = (command: string, extra: object = {}): Promise<ResponseData> =>
    request("cast", {
      id: current.current,
      ip: device?.ip,
      sessionId: sid.current,
      command,
      ...extra,
    });
  useEffect(() => {
    let active = true;
    const sleep = (ms: number) =>
      new Promise((resolve) => setTimeout(resolve, ms));
    async function launch() {
      if (!device) throw Error("Válassz tévét a Távirányító oldalon.");
      sid.current = "";
      current.current = film.id;
      const next = await following(film);
      if (!active) return;
      const tv = await api.devices.tv("jellyfin", device.ip, device.mac || "");
      if (!active) return;
      if (tv.error) throw Error(tv.error);
      tell("Várakozás a tévé Jellyfin-kapcsolatára…");
      for (let i = 0; i < 20 && active; i++) {
        const r = await call("status");
        if (!active) return;
        if (r.error) throw Error(r.error);
        if (r.sessionId) {
          sid.current = r.sessionId;
          break;
        }
        await sleep(1000);
      }
      if (!active) return;
      if (!sid.current)
        throw Error(
          "A tévé nem kapcsolódott. Ellenőrizd a szervercímet, és jelentkezz be ugyanazzal a Jellyfin-profillal.",
        );
      const r = await call("PlayNow", {
        position: film.position,
        audioStreamIndex: options.audio >= 0 ? options.audio : undefined,
        subtitleStreamIndex:
          options.subtitle >= -1 ? options.subtitle : undefined,
        next,
      });
      if (r.error || r.waiting)
        throw Error(r.error || "A kapcsolat megszakadt.");
      mark(true);
      tell("Lejátszás ellenőrzése…");
      let started = false;
      for (let i = 0; active; i++) {
        await sleep(started ? 2500 : 1000);
        if (!active) return;
        const result = await call("status");
        if (!active) return;
        if (result.error || result.waiting)
          throw Error(result.error || "A tévé kapcsolata megszakadt.");
        if (next && result.current === next && started) {
          current.current = next;
          set(undefined);
          tell("A következő epizód elindult.");
          continue;
        }
        if (result.playing) {
          started = true;
          set(result);
          tell(result.paused ? "Szünet" : "Lejátszás a tévén");
        } else if (started) {
          set(undefined);
          mark(false);
          tell("A lejátszás befejeződött.");
          return;
        } else if (i >= 19)
          throw Error("A tévé nem igazolta vissza a lejátszást.");
      }
    }
    const timer = setTimeout(
      () =>
        launch().catch((e) => {
          if (active) warn(e.message);
        }),
      0,
    );
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [attempt]);
  async function control(command: string, delta = 0) {
    const position = Math.min(
      status?.duration || Number.MAX_SAFE_INTEGER,
      Math.max(0, (status?.position || 0) + delta * 1e7),
    );
    const r = await call(command, { position });
    if (r.error || r.waiting) warn(r.error || "A tévé nem elérhető.");
    else if (command === "Stop") close();
    else if (command === "PlayPause")
      set((old) => ({ ...old, paused: !old?.paused }));
  }
  return (
    <div className="space-y-4">
      <p className="text-sm text-teal-300">{device?.name}</p>
      <p role="status">{error || message}</p>
      {sent && !status && (
        <button className={button} onClick={() => control("Stop")}>
          <FiSquare />
          Leállítás
        </button>
      )}
      {status && (
        <>
          <p>
            {stamp(status.position || 0)} / {stamp(status.duration || 0)}
          </p>
          <div className="flex flex-wrap gap-2">
            <button className={button} onClick={() => control("Seek", -10)}>
              −10 mp
            </button>
            <button className={button} onClick={() => control("PlayPause")}>
              {status.paused ? <FiPlay /> : <FiPause />}
              {status.paused ? "Folytatás" : "Szünet"}
            </button>
            <button className={button} onClick={() => control("Seek", 10)}>
              +10 mp
            </button>
            <button className={button} onClick={() => control("Stop")}>
              <FiSquare />
              Leállítás
            </button>
          </div>
        </>
      )}
      {error && device && (
        <button
          className={button}
          onClick={() => {
            warn("");
            set(undefined);
            tell("Kapcsolódás…");
            mark(false);
            retry((x) => x + 1);
          }}
        >
          Újra
        </button>
      )}
    </div>
  );
}
export function PlaybackProvider({
  device,
  children,
}: {
  device?: Device;
  children: ReactNode;
}) {
  const [job, change] = useState<Job>();
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = dialog.current;
    if (job) d?.showModal();
    return () => d?.close();
  }, [job]);
  const start: Start = (film, tv, options) =>
    change({
      film: { ...film, position: options.restart ? 0 : film.position },
      tv,
      device,
      options,
    });
  async function ended() {
    if (!job) return;
    const id = await following(job.film);
    if (id) {
      const r: ResponseData = await request("playItem", { id });
      if (r.film) {
        const film = r.film;
        change((old) =>
          old === job
            ? { ...job, film: { ...film, position: 0 }, options: defaults }
            : old,
        );
        return;
      }
    }
  }
  const close = () => {
    change(undefined);
    setTimeout(() => window.dispatchEvent(new Event("player-closed")), 800);
  };
  return (
    <Playback.Provider value={start}>
      {children}
      {job && (
        <dialog
          ref={dialog}
          onCancel={close}
          className="m-auto w-[min(94vw,900px)] space-y-4 rounded-3xl border border-white/10 bg-[#151f2f] p-5 text-slate-100 backdrop:bg-black/80"
        >
          <header className="flex items-center justify-between gap-3">
            <h2 className="text-lg font-semibold">{job.film.title}</h2>
            <button
              aria-label="Lejátszó bezárása"
              className={button}
              onClick={close}
            >
              <FiX />
            </button>
          </header>
          {job.tv ? (
            <Cast job={job} close={close} />
          ) : (
            <>
              <Player
                key={job.film.id}
                film={job.film}
                audio={job.options.audio}
                subtitle={
                  job.options.subtitle === -2
                    ? (job.film.tracks.find(
                        (t) => t.type === "Subtitle" && t.text && t.default,
                      )?.index ?? -1)
                    : job.options.subtitle
                }
                done={ended}
              />
              <button
                className={button}
                onClick={() => request("web", { id: job.film.id })}
              >
                Megnyitás Jellyfinben ↗
              </button>
            </>
          )}
        </dialog>
      )}
    </Playback.Provider>
  );
}
