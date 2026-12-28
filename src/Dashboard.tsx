import { MediaOverview } from "./features/overview/MediaOverview";
import type { DownloadState } from "./features/downloads/Downloads";
import { Weather } from "./components/Weather";
import { useState } from "react";
import {
  FiTv,
  FiMic,
  FiStar,
  FiSliders,
  FiPower,
  FiRefreshCw,
  FiMinus,
  FiPlus,
  FiChevronRight,
  FiVolume2,
  FiVolumeX,
  FiCast,
} from "react-icons/fi";
import { SiJellyfin, SiNetflix } from "react-icons/si";
import { Landscape } from "./components/ui/Landscape";
import { useDashboard } from "./features/television/useDashboard";
import type { useTelevision } from "./features/television/useTelevision";
import type { useMicrophone } from "./features/microphone/useMicrophone";
import type { Device } from "./services/desktop";

const icon = "rounded-xl p-2 text-slate-400 hover:bg-white/10 hover:text-white";
const pill =
  "rounded-xl bg-white/5 px-3 py-2 text-sm text-slate-300 hover:bg-white/10 aria-pressed:bg-teal-300 aria-pressed:text-slate-950";
const apps: Record<string, string> = {
  "org.jellyfin.webos": "Jellyfin",
  netflix: "Netflix",
  "com.webos.app.home": "Kezdőlap",
  "youtube.leanback.v4": "YouTube",
  "com.webos.app.livetv": "Élő TV",
};
export function Dashboard({
  remote,
  downloads,
  mic,
  open,
  visible,
}: {
  downloads: DownloadState;
  remote: ReturnType<typeof useTelevision>;
  mic: ReturnType<typeof useMicrophone>;
  open: (tab: number) => void;
  visible: boolean;
}) {
  const { devices, busy, send, found, scanning, result } = remote;
  const { states, prefs, update } = useDashboard(devices, busy, visible);
  const [filter, choose] = useState("*");
  const [editing, edit] = useState("");

  const items = [
    ...devices.map((device) => {
      const s = states[device.ip];
      const online = s?.online ?? found.some((f) => f.ip === device.ip);
      const power = s?.power;
      const standby = power === "standby" || power === "off";
      return {
        id: "tv:" + device.id,
        device,
        name: device.name,
        Icon: FiTv,
        online: online && !standby,
        status: standby
          ? "Készenlét"
          : online
            ? power === "screen_off"
              ? "Kijelző kikapcsolva"
              : s?.paired === false
                ? "Párosítható"
                : "Elérhető"
            : !s || scanning
              ? "Keresés…"
              : "Nem elérhető",
        detail: s?.appId ? (apps[s.appId] ?? s.appId) : device.ip,
        tab: 1,
      };
    }),
    {
      id: "server",
      name: "Jellyfin",
      Icon: SiJellyfin,
      online: states.server?.online,
      status: !states.server
        ? "Ellenőrzés…"
        : states.server.online
          ? "Elérhető"
          : "Nem elérhető",
      detail: "Helyi médiaszerver",
      tab: 2,
      device: undefined,
    },
    {
      id: "mic",
      name: "Mikrofon",
      Icon: FiMic,
      online: mic.active,
      status: mic.active ? "Aktív" : "Kikapcsolva",
      detail:
        mic.inputs.find((d) => d.deviceId === mic.id)?.label ||
        "Alapértelmezett bemenet",
      tab: 3,
      device: undefined,
    },
  ].map((i) => ({
    ...i,
    room: prefs[i.id]?.room || "Besorolatlan",
    name: prefs[i.id]?.name || i.name,
    favorite: prefs[i.id]?.favorite,
  }));
  const rooms = [...new Set(items.map((i) => i.room))];
  const filters = [
    ["*", "Összes"],
    ["fav", "Kedvencek"],
    ...rooms.map((r) => ["room:" + r, r]),
  ];
  const current = filters.some(([k]) => k === filter) ? filter : "*";
  const shown = items
    .filter(
      (i) =>
        current === "*" ||
        (current === "fav" ? i.favorite : current === "room:" + i.room),
    )
    .sort((a, b) => Number(!!b.favorite) - Number(!!a.favorite));
  function go(device: Device | undefined, tab: number) {
    if (device) remote.setId(device.id);
    open(tab);
  }
  return (
    <section className="space-y-5">
      <div className="relative isolate overflow-hidden rounded-3xl bg-[#10333e]">
        <div className="relative overflow-hidden">
          <Landscape />
          <div className="relative w-fit bg-gradient-to-r from-[#10333e] via-[#10333e]/85 to-transparent py-4 pl-6 pr-16">
            <p className="text-sm font-medium capitalize text-teal-200">
              {new Date().toLocaleDateString("hu-HU", {
                month: "long",
                day: "numeric",
                weekday: "long",
              })}
            </p>
            <h1 className="my-2 text-3xl font-semibold tracking-tight">
              Az otthonom
            </h1>
            <p className="text-sm text-slate-200">
              {devices.length} tévé ·{" "}
              {states.server?.online === undefined
                ? "Szerver ellenőrzése…"
                : states.server.online
                  ? "A médiaszerver elérhető"
                  : "A médiaszerver nem elérhető"}
            </p>
          </div>
        </div>
        <Weather visible={visible} />{" "}
      </div>
      <MediaOverview
        open={open}
        visible={visible}
        downloads={downloads}
        device={remote.selected}
      >
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-semibold">Eszközök</h2>
          <button
            className="flex items-center gap-2 text-sm text-teal-300"
            disabled={scanning || !!busy}
            onClick={remote.refresh}
          >
            <FiRefreshCw className={scanning ? "animate-spin" : ""} />
            {scanning ? "Keresés…" : "Újrakeresés"}
          </button>
        </div>
        <div className="flex flex-wrap gap-2">
          {filters.map(([k, label]) => (
            <button
              key={k}
              className={pill + " max-w-full truncate"}
              aria-pressed={current === k}
              onClick={() => choose(k)}
            >
              {label}
            </button>
          ))}
        </div>
        {(busy || result.error || result.message || mic.error) && (
          <p role="status" className="rounded-xl bg-slate-800 p-3 text-sm">
            {busy
              ? busy === "jellyfin"
                ? "Jellyfin indítása és automatikus csatlakozás…"
                : "Parancs folyamatban…"
              : result.error || result.message || mic.error}
          </p>
        )}
        <div className="grid items-start gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {shown.map(
            ({
              id,
              name,
              room,
              device: d,
              Icon,
              detail,
              status,
              online,
              tab,
              favorite,
            }) => {
              const s = d ? states[d.ip] : undefined;
              const selected = d?.id === remote.selected?.id && !!d;
              return (
                <article
                  key={id}
                  className={
                    "min-w-0 rounded-3xl border bg-[#151f2f] p-4 " +
                    (selected ? "border-teal-300/40" : "border-white/10")
                  }
                >
                  <div className="flex items-center gap-1">
                    <div
                      className={
                        "mr-2 rounded-2xl p-3 text-xl " +
                        (id === "server"
                          ? "bg-violet-400/15 text-violet-300"
                          : id === "mic"
                            ? "bg-sky-400/15 text-sky-300"
                            : "bg-teal-300/10 text-teal-300")
                      }
                    >
                      <Icon />
                    </div>
                    <span className="flex flex-1 items-center gap-2 text-xs text-slate-300">
                      <span
                        className={
                          "size-2 rounded-full " +
                          (online ? "bg-teal-300" : "bg-slate-500")
                        }
                      />
                      {status}
                    </span>
                    <button
                      aria-pressed={!!favorite}
                      aria-label={name + " kedvenc"}
                      className={icon}
                      onClick={() => update(id, { favorite: !favorite })}
                    >
                      <FiStar
                        className={
                          favorite ? "fill-amber-300 text-amber-300" : ""
                        }
                      />
                    </button>
                    <button
                      className={icon}
                      aria-label={name + " beállításai"}
                      aria-expanded={editing === id}
                      onClick={() => edit(editing === id ? "" : id)}
                    >
                      <FiSliders />
                    </button>
                  </div>
                  <button
                    className="mt-4 flex w-full items-center justify-between text-left"
                    onClick={() => go(d, tab)}
                  >
                    <span className="min-w-0">
                      <span className="block truncate text-xs text-slate-400">
                        {room}
                      </span>
                      <strong className="block truncate text-lg font-semibold">
                        {name}
                      </strong>
                    </span>
                    <FiChevronRight />
                  </button>
                  <p
                    className="mb-4 truncate text-sm text-slate-400"
                    title={detail}
                  >
                    {detail}
                  </p>
                  {editing === id && (
                    <form
                      className="mb-4 space-y-3 rounded-xl bg-black/20 p-3 text-sm"
                      onSubmit={(e) => {
                        e.preventDefault();
                        const data = new FormData(e.currentTarget);
                        update(id, {
                          name: String(data.get("name")).trim(),
                          room: String(data.get("room")).trim(),
                        });
                        edit("");
                        choose("*");
                      }}
                    >
                      {["name", "room"].map((k) => (
                        <label className="block" key={k}>
                          {k === "name" ? "Megjelenített név" : "Szoba"}
                          <input
                            name={k}
                            maxLength={40}
                            list={k === "room" ? "rooms" : undefined}
                            defaultValue={k === "name" ? name : prefs[id]?.room}
                            placeholder="Pl. Nappali"
                            className="mt-1 w-full rounded-lg bg-slate-800 p-2"
                          />
                        </label>
                      ))}
                      <datalist id="rooms">
                        {rooms
                          .filter((r) => r !== "Besorolatlan")
                          .map((r) => (
                            <option key={r}>{r}</option>
                          ))}
                      </datalist>
                      <button className={pill}>Mentés</button>{" "}
                      <button
                        type="button"
                        className={pill}
                        onClick={() => edit("")}
                      >
                        Mégse
                      </button>
                    </form>
                  )}
                  {d ? (
                    <fieldset
                      disabled={!!busy || scanning || !s}
                      className="space-y-3 disabled:opacity-60"
                    >
                      {s?.paired === false && online ? (
                        <button
                          className={pill}
                          onClick={() => send("pair", d)}
                        >
                          Párosítás
                        </button>
                      ) : (
                        <>
                          <div className="flex items-center justify-between rounded-xl bg-black/20 p-1">
                            <button
                              className={icon + " text-teal-300"}
                              aria-label={
                                online ? "Kikapcsolás" : "Bekapcsolás"
                              }
                              onClick={() => send(online ? "off" : "wake", d)}
                            >
                              <FiPower />
                            </button>
                            <button
                              className={icon}
                              disabled={!online}
                              aria-label="Halkítás"
                              onClick={() => send("down", d)}
                            >
                              <FiMinus />
                            </button>
                            <span className="text-sm tabular-nums">
                              {online ? (s?.volume ?? "–") : "–"}
                            </span>
                            <button
                              className={icon}
                              disabled={!online}
                              aria-label="Hangosítás"
                              onClick={() => send("up", d)}
                            >
                              <FiPlus />
                            </button>
                            <button
                              className={icon}
                              disabled={!online}
                              aria-label={s?.muted ? "Hang vissza" : "Némítás"}
                              onClick={() =>
                                send(s?.muted ? "sound" : "mute", d)
                              }
                            >
                              {s?.muted ? <FiVolumeX /> : <FiVolume2 />}
                            </button>
                          </div>
                          <div className="grid grid-cols-2 gap-2">
                            {(["jellyfin", "netflix"] as const).map((a) => (
                              <button
                                key={a}
                                className={
                                  pill +
                                  " flex items-center justify-center gap-2"
                                }
                                onClick={() => send(a, d)}
                              >
                                {a === "jellyfin" ? (
                                  <SiJellyfin className="text-violet-300" />
                                ) : (
                                  <SiNetflix className="text-red-500" />
                                )}
                                {apps[a] ?? "Jellyfin"}
                              </button>
                            ))}
                          </div>
                        </>
                      )}
                    </fieldset>
                  ) : id === "server" ? (
                    <button
                      className={pill + " flex items-center gap-2"}
                      onClick={() => open(2)}
                    >
                      <FiCast />
                      Médiavezérlés
                    </button>
                  ) : (
                    <button
                      className={pill}
                      disabled={mic.busy}
                      onClick={() => (mic.active ? mic.stop() : mic.start())}
                    >
                      {mic.active ? "Leállítás" : "Mikrofon indítása"}
                    </button>
                  )}
                </article>
              );
            },
          )}
          {!shown.length && (
            <p className="text-slate-400">
              A csillaggal jelölheted meg a kedvenc eszközeidet.
            </p>
          )}
          {!devices.length && current === "*" && (
            <button
              className="flex items-center justify-center gap-3 rounded-2xl border border-dashed border-slate-600 p-5 text-teal-200"
              onClick={() => open(1)}
            >
              <FiTv />
              {scanning ? "Tévék keresése…" : "Tévé hozzáadása"}
            </button>
          )}
        </div>
      </MediaOverview>
    </section>
  );
}
