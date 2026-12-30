import { useEffect, useState } from "react";
import { FiCast, FiFolder, FiMonitor, FiSquare } from "react-icons/fi";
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
export function TvSharing({
  selected,
  mode,
}: {
  selected?: Device;
  mode: number;
}) {
  const [busy, setBusy] = useState(false);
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
  async function send(action: "file" | "stop" | "screen" | "disconnect") {
    setBusy(true);
    setNote("");
    try {
      const result = await desktop.media(action, selected?.ip);
      if (action === "disconnect" || action === "screen")
        setNote(result.error || result.message || "");
      else {
        setState(result);
        setTarget(selected?.name || "");
      }
    } catch {
      setNote("Indítsd újra az alkalmazást a megosztáshoz.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <section hidden={mode === 0} className="mt-4">
      <article hidden={mode !== 2} className="rounded-2xl bg-slate-800 p-5">
        <h2 className="flex items-center gap-2 text-lg font-semibold">
          <FiCast className="text-teal-300" />
          Médiafájl küldése
        </h2>
        <div className="my-4 flex items-center justify-between gap-2 text-sm">
          <span className="truncate">
            {state.active ? target : selected?.name || "Nincs kiválasztott TV"}
          </span>
        </div>
        <p className="mb-4 text-sm text-slate-300">
          {state.active
            ? state.name
            : "Videó, zene vagy kép a PC-ről. A fájl a tévé böngészőjében nyílik meg, legfeljebb 4 órára."}
        </p>
        <button
          disabled={busy || (!selected && !state.active)}
          className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-teal-300 p-3 font-semibold text-slate-950 disabled:opacity-50"
          onClick={() => send(state.active ? "stop" : "file")}
        >
          {state.active ? <FiSquare /> : <FiFolder />}
          {busy
            ? "Kis türelmet…"
            : state.active
              ? "Fájlmegosztás leállítása"
              : "Fájl kiválasztása és küldése"}
        </button>
        <p role="status" className="mt-3 text-sm text-slate-300">
          {state.error ||
            state.message ||
            (state.active
              ? state.fetched
                ? "A tévé lekérte a fájlt. A lejátszást a TV-n vezérelheted."
                : "Várakozás a tévére. Ha szükséges, nyomj lejátszást a TV-n. Ellenőrizd a PC tűzfalát, ha nem tölt be."
              : "MP4, WebM, MP3, WAV, M4A, JPG, PNG, WebP")}
        </p>
      </article>
      <article
        hidden={mode !== 1}
        className="rounded-2xl border border-slate-700 p-5"
      >
        <h2 className="flex items-center gap-2 text-lg font-semibold">
          <FiMonitor className="text-teal-300" />
          Képernyőtükrözés
        </h2>
        <p className="my-3 text-sm text-slate-300">
          A teljes képernyő és a rendszerhang megosztásához válassz vezeték
          nélküli kijelzőt a Windowsban. Az aktív Miracast-kapcsolatot az alábbi
          gombbal tudod bontani.
        </p>
        {state.active && (
          <p className="mb-3 text-amber-200">
            A tükrözéshez előbb állítsd le a fájlmegosztást a Fájlküldés fülön.
          </p>
        )}
        <button
          disabled={busy || state.active}
          onClick={() => send("screen")}
          className="w-full cursor-pointer rounded-xl bg-slate-700 p-3 font-semibold hover:bg-slate-600 disabled:opacity-50"
        >
          Kijelző kiválasztása
        </button>
        <button
          id="disconnect-screen"
          disabled={busy}
          onClick={() => send("disconnect")}
          className="mt-2 flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-rose-400/40 p-3 font-semibold text-rose-300 hover:bg-rose-400/10 disabled:opacity-50"
        >
          <FiSquare />
          Tükrözés leállítása
        </button>
        <p role="status" className="mt-2 text-sm text-slate-300">
          {note}
        </p>
      </article>
    </section>
  );
}
