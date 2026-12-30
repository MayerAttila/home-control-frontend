import { useState } from "react";
import { capabilities } from "../../platform";
import { TvSharing } from "../media/Media";
import { RemotePanel } from "./RemotePanel";
import { useTelevision } from "./useTelevision";
import { FiTv, FiRefreshCw, FiLink, FiLoader } from "react-icons/fi";
export default function Tv({
  remote,
  visible,
}: {
  visible: boolean;
  remote: ReturnType<typeof useTelevision>;
}) {
  const [mode, choose] = useState(0);
  const {
    found,
    devices,
    selected,
    busy,
    result,
    scanning,
    refresh,
    send,
    setId,
  } = remote;
  return (
    <section className="mt-0">
      {capabilities.mirrorScreen && (
        <div
          className="mb-4 flex flex-wrap gap-1"
          role="group"
          aria-label="TV funkciók"
        >
          {["Távirányító", "Képernyőtükrözés", "Fájlküldés"].map((t, i) => (
            <button
              key={t}
              aria-pressed={mode === i}
              className="rounded-xl px-3 py-2 text-sm font-medium text-slate-300 hover:bg-white/5 aria-pressed:bg-teal-300/10 aria-pressed:text-teal-200"
              onClick={() => choose(i)}
            >
              {t}
            </button>
          ))}
        </div>
      )}
      <fieldset
        hidden={mode === 1}
        disabled={!!busy || scanning}
        className="min-w-0 space-y-3"
      >
        <div className="flex items-center gap-2 rounded-2xl bg-slate-800 p-2">
          <h2 className="flex shrink-0 items-center gap-2 px-1 text-sm font-semibold sm:px-2">
            <FiTv className="size-5 text-teal-300" />
            <span className="max-sm:sr-only">LG webOS</span>
          </h2>
          <select
            id="tv-list"
            aria-label="Tévé kiválasztása"
            title={selected?.name}
            disabled={!devices.length}
            value={selected?.id || ""}
            className="h-9 min-w-0 flex-1 rounded-lg border border-slate-700 bg-slate-900 p-2 text-sm focus:outline-teal-300"
            onChange={(e) => {
              const device = devices.find((d) => d.id === e.target.value);
              setId(e.target.value);
              if (device && found.some((f) => f.id === device.id))
                void send("pair", device);
            }}
          >
            <option value="" disabled>
              {scanning
                ? "Tévék keresése…"
                : devices.length
                  ? "Válassz egy tévét"
                  : "Nem található LG tévé"}
            </option>
            {devices.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name} · {d.ip}
                {found.some((f) => f.id === d.id) ? "" : " (mentett)"}
              </option>
            ))}
          </select>

          <button
            title="Újrakeresés"
            aria-label="Újrakeresés"
            onClick={refresh}
            className="grid size-9 shrink-0 place-items-center rounded-lg text-slate-300 hover:bg-slate-700 hover:text-white"
          >
            <FiRefreshCw className={scanning ? "animate-spin" : ""} />
          </button>
          <button
            disabled={!selected}
            title="Kapcsolat ellenőrzése"
            aria-label="Kapcsolat ellenőrzése"
            onClick={() => send("pair")}
            className="grid size-9 shrink-0 place-items-center rounded-lg bg-teal-300/10 text-teal-300 hover:bg-teal-300/20"
          >
            {busy === "pair" ? (
              <FiLoader className="animate-spin" />
            ) : (
              <FiLink />
            )}
          </button>
        </div>
        {mode === 0 && selected && visible && (
          <RemotePanel key={selected.id} device={selected} remote={remote} />
        )}
      </fieldset>
      {mode !== 1 &&
        (scanning || busy || result.error || result.message || !selected) && (
          <p
            role="status"
            className={
              result.error
                ? "mt-4 text-sm text-rose-300"
                : "mt-4 text-sm text-slate-300"
            }
          >
            {scanning
              ? "LG tévék keresése a helyi hálózaton…"
              : busy
                ? busy === "wake"
                  ? "Ébresztés és állapotellenőrzés… Ez akár fél percig is tarthat."
                  : busy === "jellyfinAddress"
                    ? "Szervercím küldése…"
                    : busy === "jellyfin"
                      ? "Jellyfin indítása és automatikus csatlakozás…"
                      : busy === "netflix"
                        ? "Netflix" +
                          " indítása… Szükség esetén a tévé is bekapcsol."
                        : "Kapcsolódás… Hagyd jóvá a kérést a tévén, ha megjelenik."
                : result.error ||
                  result.message ||
                  (!found.length
                    ? "Kapcsold be a TV-t, ellenőrizd a közös hálózatot, majd indíts új keresést."
                    : "Válassz egy tévét, majd hagyd jóvá a párosítást a képernyőjén.")}
          </p>
        )}
      {mode === 0 && selected && !selected.mac && !busy && !scanning && (
        <p className="mt-2 text-xs text-amber-200">
          Az ébresztési cím még nem ismert. Bekapcsolt tévénél ellenőrizd a
          kapcsolatot.
        </p>
      )}
      {capabilities.mirrorScreen && (
        <TvSharing mode={mode} selected={selected} />
      )}
    </section>
  );
}
