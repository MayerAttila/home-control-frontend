import { useEffect, useState } from "react";
import {
  FiCast,
  FiVideo,
  FiMonitor,
  FiSquare,
  FiMusic,
  FiImage,
  FiTv,
  FiWifi,
  FiLoader,
  FiArrowUpRight,
} from "react-icons/fi";
import { desktop, type Device, type MediaResult } from "../../services/desktop";
export function JellyfinLink() {
  const [library, setLibrary] = useState("");
  return (
    <div className="mt-4">
      <button
        id="open-jellyfin"
        className="w-full cursor-pointer rounded-xl bg-teal-300 p-3 font-semibold text-slate-950"
        onClick={async () => {
          try {
            const reply = await desktop.media("jellyfin");
            setLibrary(reply.error || reply.message || "");
          } catch {
            setLibrary("A Jellyfin nem érhető el.");
          }
        }}
      >
        Jellyfin médiatár megnyitása
      </button>
      <p role="status" className="mt-1 text-sm text-slate-300">
        {library}
      </p>
    </div>
  );
}
const kinds = [
  ["file-video", "Videó", "MP4, WebM", FiVideo, "bg-teal-300/10 text-teal-200"],
  [
    "file-audio",
    "Zene",
    "MP3, WAV, M4A",
    FiMusic,
    "bg-violet-400/15 text-violet-200",
  ],
  [
    "file-image",
    "Kép",
    "JPG, PNG, WebP",
    FiImage,
    "bg-amber-400/10 text-amber-200",
  ],
] as const;
type Action =
  (typeof kinds)[number][0] | "file" | "screen" | "disconnect" | "stop";
export function TvSharing({ selected }: { selected?: Device }) {
  const [busy, setBusy] = useState<Action>();
  const [state, setState] = useState<MediaResult>({});
  const [note, setNote] = useState("");
  const [target, setTarget] = useState("");
  useEffect(() => {
    if (!state.active) return;
    let valid = true;
    const timer = setInterval(async () => {
      const status = await desktop.media("status");
      if (valid)
        setState((prev) => ({
          ...prev,
          ...status,
          ...(!status.active ? { message: "A megosztás lejárt." } : {}),
        }));
    }, 1500);
    return () => {
      valid = false;
      clearInterval(timer);
    };
  }, [state.active]);
  async function send(action: Action) {
    setBusy(action);
    if (action === "screen" || action === "disconnect") setNote("");
    try {
      const result = await desktop.media(action, selected?.ip);
      if (action === "disconnect" || action === "screen")
        setNote(result.error || result.message || "");
      else {
        setState(result);
        setTarget(selected?.name || "");
      }
    } catch {
      if (action === "screen" || action === "disconnect")
        setNote(
          "A Windows nem válaszolt. Próbáld meg a Win + K billentyűkkel.",
        );
      else
        setState((prev) => ({
          ...prev,
          error: "A fájlmegosztás nem érhető el.",
        }));
    } finally {
      setBusy(undefined);
    }
  }
  return (
    <div className="grid min-w-0 gap-4 md:self-stretch md:grid-rows-[auto_auto]">
      <article className="flex min-w-0 flex-col gap-4 rounded-3xl border border-white/10 bg-[#151f2f] p-4 xl:p-6">
        <header className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 font-semibold text-lg">
            <FiMonitor className="text-teal-300" /> Képernyőtükrözés
          </h2>
          <span className="rounded-lg bg-white/5 px-2.5 py-1 text-xs text-slate-300">
            Miracast
          </span>
        </header>
        <div className="relative flex min-h-28 flex-1 items-center justify-center gap-4 overflow-hidden rounded-2xl bg-gradient-to-br from-teal-950/60 via-slate-900 to-indigo-950/70 px-4 py-4 sm:gap-8">
          <div className="grid justify-items-center gap-2 text-sm text-slate-200">
            <div
              aria-hidden
              className="relative h-12 w-20 rounded-md border-2 border-slate-400 bg-slate-950 p-1 after:absolute after:-bottom-1.5 after:-left-2 after:h-1 after:w-[calc(100%+1rem)] after:rounded-b-lg after:bg-slate-400"
            >
              <div className="size-full rounded-sm bg-gradient-to-tr from-indigo-600 via-sky-600 to-teal-200" />
            </div>
            <span className="mt-1">Ez a gép</span>
          </div>
          <div
            aria-hidden
            className="mb-6 flex w-1/4 max-w-36 items-center gap-2 text-teal-300"
          >
            <div className="flex-1 border-t border-dashed border-teal-300/40" />
            <FiWifi className="size-5" />
            <div className="flex-1 border-t border-dashed border-teal-300/40" />
          </div>
          <div className="grid justify-items-center gap-2 text-sm text-slate-200">
            <div
              aria-hidden
              className="relative h-14 w-24 rounded-md border-2 border-slate-400 bg-slate-950 p-1 after:absolute after:-bottom-2 after:left-1/3 after:h-1 after:w-1/3 after:rounded-full after:bg-slate-400"
            >
              <div className="size-full rounded-sm bg-gradient-to-tr from-indigo-600 via-sky-600 to-teal-200" />
            </div>
            <span className="mt-1">Kijelző</span>
          </div>
        </div>
        <p className="text-sm text-slate-300">
          A képernyő és a hang megosztásához válassz tévét a Windows{" "}
          <kbd className="rounded border border-white/15 bg-slate-800 px-1.5 py-0.5 text-xs whitespace-nowrap">
            Win + K
          </kbd>{" "}
          paneljén.
        </p>
        <div className="flex flex-wrap gap-2">
          <button
            disabled={!!busy || state.active}
            onClick={() => send("screen")}
            className="inline-flex min-h-11 flex-auto items-center justify-center gap-2 rounded-xl bg-teal-300 px-3 text-sm font-semibold text-slate-950 hover:bg-teal-200"
          >
            {busy === "screen" ? (
              <FiLoader className="animate-spin" />
            ) : (
              <FiCast />
            )}
            Kijelző kiválasztása
          </button>
          <button
            id="disconnect-screen"
            disabled={!!busy}
            onClick={() => send("disconnect")}
            className="inline-flex min-h-11 flex-auto items-center justify-center gap-2 rounded-xl border border-rose-400/30 px-3 text-sm font-medium text-rose-300 hover:bg-rose-400/10"
          >
            {busy === "disconnect" ? (
              <FiLoader className="animate-spin" />
            ) : (
              <FiSquare />
            )}
            Tükrözés leállítása
          </button>
        </div>
        {state.active && (
          <p className="text-sm text-amber-200">
            A tükrözéshez előbb állítsd le a fájlmegosztást.
          </p>
        )}
        <p role="status" className="text-sm text-slate-300 empty:hidden">
          {note}
        </p>
      </article>
      <article className="flex min-w-0 flex-col gap-4 rounded-3xl border border-white/10 bg-[#151f2f] p-4 xl:p-6">
        <header className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 text-lg font-semibold">
            <FiCast className="text-teal-300" />
            Médiafájl küldése
          </h2>
          <span className="inline-flex min-w-0 max-w-full items-center gap-2 rounded-lg bg-white/5 px-2.5 py-1.5 text-xs text-slate-200">
            <FiTv className="shrink-0 text-teal-300" />
            <span className="truncate">
              {state.active ? target : selected?.name || "Válassz tévét fent"}
            </span>
          </span>
        </header>
        {state.active ? (
          <div className="flex flex-1 flex-col justify-center gap-3 rounded-2xl bg-slate-900/70 p-4">
            <p className="break-all font-medium">{state.name}</p>
            <p className="text-sm text-teal-200">
              {state.fetched
                ? "A tévé lekérte a fájlt."
                : "Várakozás a tévére…"}
            </p>
            <button
              disabled={!!busy}
              onClick={() => send("stop")}
              className="flex min-h-11 items-center justify-center gap-2 rounded-xl bg-rose-400/10 text-sm text-rose-200"
            >
              <FiSquare />
              Fájlmegosztás leállítása
            </button>
          </div>
        ) : (
          <>
            <p className="text-sm text-slate-300">
              Válassz fájlt a gépről. A tévé böngészőjében nyílik meg,
              legfeljebb 4 órára.
            </p>
            <div className="grid flex-1 grid-cols-3 gap-2 xl:gap-3">
              {kinds.map(([key, label, formats, Icon, color]) => (
                <button
                  key={key}
                  disabled={!!busy || !selected}
                  onClick={() => send(key)}
                  aria-label={label + " küldése"}
                  className="group relative flex min-w-0 flex-col items-center justify-center gap-1.5 rounded-2xl border border-white/5 bg-slate-900/70 px-1 py-4 enabled:hover:border-teal-300/40 enabled:hover:bg-slate-800"
                >
                  <FiArrowUpRight className="absolute top-3 right-3 hidden text-slate-400 group-hover:text-teal-200 lg:block" />
                  <span
                    className={
                      "grid size-10 place-items-center rounded-xl text-xl " +
                      color
                    }
                  >
                    {busy === key ? (
                      <FiLoader className="animate-spin" />
                    ) : (
                      <Icon />
                    )}
                  </span>
                  <span className="font-semibold">{label}</span>
                  <span className="text-center text-xs text-slate-400">
                    {formats}
                  </span>
                </button>
              ))}
            </div>
            <button
              disabled={!!busy || !selected}
              className="self-start text-sm font-medium text-teal-300 hover:underline"
              onClick={() => send("file")}
            >
              Összes támogatott fájl tallózása →
            </button>
          </>
        )}
        <p role="status" className="text-sm text-slate-300 empty:hidden">
          {state.error || state.message}
        </p>
      </article>
    </div>
  );
}
