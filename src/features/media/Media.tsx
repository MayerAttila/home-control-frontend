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
export function TvSharing({ selected }: { selected?: Device }) {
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
    <section className="min-w-0 space-y-3 rounded-3xl border border-white/10 bg-[#151f2f] p-4 md:col-start-2">
      <article className="flex flex-wrap items-center gap-2">
        <h2 className="mr-auto flex items-center gap-2 font-semibold">
          <FiCast className="text-teal-300" /> Médiafájl küldése
        </h2>
        <button
          title="Videó, zene vagy kép megnyitása a tévén"
          disabled={busy || (!selected && !state.active)}
          className="flex cursor-pointer items-center justify-center gap-2 rounded-xl bg-teal-300 px-3 py-2.5 text-sm font-semibold text-slate-950 disabled:opacity-50"
          onClick={() => send(state.active ? "stop" : "file")}
        >
          {state.active ? <FiSquare /> : <FiFolder />}
          {busy
            ? "Kis türelmet…"
            : state.active
              ? "Fájlmegosztás leállítása"
              : "Fájl küldése"}
        </button>
        {state.active && (
          <p className="w-full truncate text-sm">
            {target} · {state.name}
          </p>
        )}
        <p role="status" className="w-full text-xs text-slate-300 empty:hidden">
          {state.error ||
            state.message ||
            (state.active
              ? state.fetched
                ? "A tévé lekérte a fájlt. A lejátszást a TV-n vezérelheted."
                : "Várakozás a tévére. Ha szükséges, nyomj lejátszást a TV-n. Ellenőrizd a PC tűzfalát, ha nem tölt be."
              : "")}
        </p>
      </article>
      <article className="flex flex-wrap items-center gap-2 border-t border-white/10 pt-3">
        <h2 className="mr-auto flex items-center gap-2 font-semibold">
          <FiMonitor className="text-teal-300" /> Képernyőtükrözés
        </h2>
        {state.active && (
          <p className="mb-3 text-amber-200">
            A tükrözéshez előbb állítsd le a fájlmegosztást.
          </p>
        )}
        <button
          disabled={busy || state.active}
          onClick={() => send("screen")}
          className="cursor-pointer rounded-xl bg-slate-700 px-3 py-2.5 text-sm font-semibold hover:bg-slate-600 disabled:opacity-50"
        >
          Kijelző kiválasztása
        </button>
        <button
          id="disconnect-screen"
          disabled={busy}
          onClick={() => send("disconnect")}
          className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-rose-400/40 px-3 py-2.5 text-sm font-semibold text-rose-300 hover:bg-rose-400/10 disabled:opacity-50"
        >
          <FiSquare />
          Tükrözés leállítása
        </button>
        <p role="status" className="w-full text-sm text-slate-300 empty:hidden">
          {note}
        </p>
      </article>
    </section>
  );
}
