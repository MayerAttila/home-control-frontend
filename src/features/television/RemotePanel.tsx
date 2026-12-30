import { api } from "../../platform";
import { useEffect, useState, useRef } from "react";
import {
  FiChevronUp,
  FiChevronDown,
  FiChevronLeft,
  FiChevronRight,
  FiCornerUpLeft,
  FiHome,
  FiLoader,
  FiPower,
  FiMinus,
  FiPlus,
  FiVolume2,
  FiVolumeX,
  FiMonitor,
  FiTrash2,
  FiRefreshCw,
} from "react-icons/fi";
import { SiJellyfin, SiNetflix } from "react-icons/si";
import {
  type Device,
  type RemoteCommand,
  type Result,
  type Shortcut,
} from "../../services/desktop";
import type { useTelevision } from "./useTelevision";

function powerState(info: Result) {
  if (info.power === "standby" || info.power === "off") return "off";
  if (info.online === false) return "offline";
  if (
    info.online &&
    ["on", "screen_saver", "screen_off"].includes(info.power ?? "")
  )
    return "on";
  return "unknown";
}
const directions = [
  ["UP", "Fel", FiChevronUp, "col-start-2"],
  ["LEFT", "Balra", FiChevronLeft, "row-start-2"],
  ["RIGHT", "Jobbra", FiChevronRight, "row-start-2 col-start-3"],
  ["DOWN", "Le", FiChevronDown, "row-start-3 col-start-2"],
] as const;
const btn =
  "flex min-w-0 items-center justify-center gap-2 rounded-xl bg-slate-700/70 p-3 text-sm font-medium hover:bg-slate-600 active:bg-teal-700";
const names: Record<string, string> = {
  "org.jellyfin.webos": "Jellyfin",
  netflix: "Netflix",
  "youtube.leanback.v4": "YouTube",
  "com.webos.app.home": "Kezdőlap",
  "com.webos.app.livetv": "Élő TV",
};
function shortcuts(key: string): Shortcut[] {
  try {
    const items = JSON.parse(localStorage.getItem(key) || "[]");
    return Array.isArray(items) ? items : [];
  } catch {
    return [];
  }
}
export function RemotePanel({
  device,
  remote,
}: {
  device: Device;
  remote: ReturnType<typeof useTelevision>;
}) {
  const storage = "tvApps:" + device.id;
  const [saved, save] = useState(() => shortcuts(storage));
  const [info, update] = useState<Result>({});
  const [note, notify] = useState<Result>({});
  const [pending, setPending] = useState(false);
  const [draft, change] = useState<number>();
  const [revision, reload] = useState(0);
  const sequence = useRef(0);
  const queue = useRef(Promise.resolve());
  const { busy, send } = remote;
  const [checking, check] = useState(false);
  const state = powerState(info);
  const on = state === "on";
  const waiting = checking || busy === "off" || busy === "wake";
  const label = waiting
    ? "Állapot ellenőrzése…"
    : on
      ? "Kikapcsolás"
      : state === "unknown"
        ? "Állapot ellenőrzése"
        : "Bekapcsolás";
  async function togglePower() {
    if (checking || busy) return;
    check(true);
    notify({});
    try {
      const latest = await api.devices.tv("status", device.ip, "");
      const actual = powerState(latest);
      if (
        actual === "unknown" ||
        state === "unknown" ||
        (actual === "on") !== on
      ) {
        update((old) => ({ ...old, ...latest, power: latest.power }));
        notify({
          error:
            actual === "unknown"
              ? "Az állapot nem ismert. Ellenőrizd a párosítást."
              : "A tévé állapota megváltozott. Ellenőrizd a gombot.",
        });
        return;
      }
      await send(on ? "off" : "wake", device);
      if (on) await new Promise((r) => setTimeout(r, 2200));
    } catch {
      notify({ error: "Az állapot ellenőrzése sikertelen." });
    } finally {
      check(false);
      reload((n) => n + 1);
    }
  }
  useEffect(() => {
    if (busy || pending || checking) return;
    let valid = true,
      loading = false;
    async function read() {
      if (document.hidden || loading) return;
      loading = true;
      try {
        const result = await api.devices.tv({ kind: "catalog" }, device.ip, "");
        if (valid) update(result);
      } catch {
        if (valid) update({ error: "Nem sikerült lekérni a tévé állapotát." });
      } finally {
        loading = false;
      }
    }
    void read();
    const timer = setInterval(read, 15000);
    document.addEventListener("visibilitychange", read);
    return () => {
      valid = false;
      clearInterval(timer);
      document.removeEventListener("visibilitychange", read);
    };
  }, [busy, pending, checking, device.ip, revision]);
  function run(cmd: RemoteCommand) {
    const seq = ++sequence.current;
    if (cmd.kind !== "key") setPending(true);
    notify({});
    queue.current = queue.current.then(async () => {
      try {
        const result = await api.devices.tv(cmd, device.ip, "");
        if (seq === sequence.current) {
          notify(result);
          if (result.volume !== undefined)
            update((i) => ({ ...i, volume: result.volume }));
        }
      } catch {
        notify({ error: "A parancs küldése sikertelen." });
      } finally {
        if (seq === sequence.current) {
          setPending(false);
          if (
            cmd.kind === "key" &&
            ["HOME", "BACK", "ENTER"].includes(cmd.value)
          )
            reload((n) => n + 1);
        }
      }
    });
  }
  function key(value: string) {
    run({ kind: "key", value });
  }
  function commit() {
    if (draft !== undefined && draft !== info.volume)
      run({ kind: "volume", value: draft });
    change(undefined);
  }
  function store(items: Shortcut[]) {
    localStorage.setItem(storage, JSON.stringify(items));
    save(items);
  }
  const id = info.appId;
  const apps = [
    ...new Map([...saved, ...(info.apps ?? [])].map((a) => [a.id, a])).values(),
  ].filter((a) => !["org.jellyfin.webos", "netflix"].includes(a.id));
  const current =
    id && (names[id] || apps.find((a) => a.id === id)?.name || id);
  return (
    <div className="space-y-3">
      <div
        role="status"
        className="flex items-center justify-between gap-2 text-sm text-slate-300"
      >
        <span className="truncate">
          {note.error ||
            info.error ||
            (current
              ? "Aktív · " + current
              : info.online
                ? "Kapcsolódva"
                : "Kapcsolódás…")}
        </span>
        <button
          aria-label="Állapot frissítése"
          className="p-2 text-teal-300"
          onClick={() => {
            notify({});
            reload((n) => n + 1);
          }}
        >
          <FiRefreshCw />
        </button>
      </div>
      <div className="grid gap-4 lg:grid-cols-[minmax(360px,0.85fr)_minmax(0,1fr)] xl:grid-cols-[minmax(400px,32rem)_minmax(0,1fr)]">
        <div className="rounded-3xl border border-white/10 bg-[#151f2f] p-4">
          <div className="mb-2 flex justify-end">
            <button
              id="remote-power"
              title={label}
              aria-label={label}
              aria-busy={waiting}
              disabled={waiting || pending}
              onClick={togglePower}
              className={
                "flex h-9 items-center gap-2 rounded-full px-3 text-xs font-semibold " +
                (waiting || state === "unknown"
                  ? "bg-slate-700 text-slate-300"
                  : on
                    ? "bg-emerald-400/15 text-emerald-300 hover:bg-emerald-400/25"
                    : "bg-rose-400/15 text-rose-300 hover:bg-rose-400/25")
              }
            >
              {waiting ? (
                <FiLoader className="animate-spin" />
              ) : (
                <FiPower className="size-4" />
              )}
              {waiting
                ? "Ellenőrzés…"
                : on
                  ? "Bekapcsolva"
                  : state === "off"
                    ? "Készenlét"
                    : state === "offline"
                      ? "Nem elérhető"
                      : "Ismeretlen"}
            </button>
          </div>
          <div className="direction-pad mx-auto grid size-48 grid-cols-3 grid-rows-3 overflow-hidden rounded-full border border-slate-600 bg-slate-800 shadow-lg">
            {directions.map(([action, label, Icon, pos]) => (
              <button
                key={action}
                aria-label={label}
                onClick={() => key(action)}
                className={
                  pos +
                  " grid place-items-center text-3xl hover:bg-slate-700 active:bg-teal-700"
                }
              >
                <Icon />
              </button>
            ))}
            <button
              className="col-start-2 row-start-2 rounded-full bg-teal-300 font-bold text-slate-950 shadow-lg hover:bg-teal-200 active:scale-95"
              onClick={() => key("ENTER")}
            >
              OK
            </button>
          </div>
          <div className="my-3 grid grid-cols-2 gap-3">
            <button className={btn} onClick={() => key("BACK")}>
              <FiCornerUpLeft />
              Vissza
            </button>
            <button className={btn} onClick={() => key("HOME")}>
              <FiHome />
              Kezdőlap
            </button>
          </div>
          <div className="flex justify-between text-sm">
            Hangerő{" "}
            <span className="tabular-nums text-teal-200">
              {draft ?? info.volume ?? "–"}
            </span>
          </div>
          <div className="mt-2 flex items-center gap-2">
            <button
              className={btn}
              aria-label="Halkítás"
              onClick={() => send("down")}
            >
              <FiMinus />
            </button>
            <input
              aria-label="Hangerő"
              className="min-w-0 flex-1 accent-teal-300"
              type="range"
              min="0"
              max="100"
              disabled={info.volume === undefined || pending}
              value={draft ?? info.volume ?? 0}
              onChange={(e) => change(e.target.valueAsNumber)}
              onPointerUp={commit}
              onPointerCancel={() => change(undefined)}
              onKeyUp={commit}
              onBlur={commit}
            />
            <button
              className={btn}
              aria-label="Hangosítás"
              onClick={() => send("up")}
            >
              <FiPlus />
            </button>
          </div>
          <button
            className={btn + " mt-3 w-full"}
            onClick={() => send(info.muted ? "sound" : "mute")}
          >
            {info.muted ? (
              <>
                <FiVolume2 />
                Hang vissza
              </>
            ) : (
              <>
                <FiVolumeX />
                Némítás
              </>
            )}
          </button>
        </div>
        <div className="space-y-4">
          <section className="rounded-3xl border border-white/10 bg-[#151f2f] p-4">
            <h3 className="mb-3 flex items-center gap-2 font-semibold">
              <FiMonitor className="text-teal-300" />
              HDMI-bemenetek
            </h3>
            <div className="grid grid-cols-3 gap-2">
              {info.inputs?.map((i) => (
                <button
                  key={i.id}
                  title={i.name}
                  className={btn + " px-1"}
                  onClick={() => run({ kind: "input", value: i.id })}
                >
                  HDMI {i.id.slice(-1)}
                </button>
              ))}
            </div>
            {!info.inputs?.length && (
              <p className="text-sm text-slate-400">Nincs elérhető bemenet.</p>
            )}
          </section>
          <section className="rounded-3xl border border-white/10 bg-[#151f2f] p-4">
            <h3 className="mb-3 font-semibold">Alkalmazások</h3>
            <div className="grid grid-cols-2 gap-2 lg:grid-cols-[repeat(auto-fit,minmax(180px,1fr))]">
              <button className={btn} onClick={() => send("jellyfin")}>
                <SiJellyfin className="text-violet-300" />
                Jellyfin
              </button>
              <button className={btn} onClick={() => send("netflix")}>
                <SiNetflix className="text-red-500" />
                Netflix
              </button>
              {apps.map((a) => (
                <div key={a.id} className="flex min-w-0">
                  <button
                    title={a.name}
                    className={btn + " flex-1"}
                    onClick={() => run({ kind: "launch", value: a.id })}
                  >
                    <span className="truncate">{a.name}</span>
                  </button>
                  {saved.some((s) => s.id === a.id) && (
                    <button
                      aria-label={a.name + " eltávolítása"}
                      className="p-2"
                      onClick={() => store(saved.filter((s) => s.id !== a.id))}
                    >
                      <FiTrash2 />
                    </button>
                  )}
                </div>
              ))}
            </div>
            {!info.apps && (
              <p className="mt-3 text-xs text-slate-400">
                Ha a tévé nem ad alkalmazáslistát, nyisd meg rajta a kívánt
                appot, majd frissítsd az állapotot.
              </p>
            )}
            {id &&
              current &&
              !id.startsWith("com.webos.app.") &&
              !["org.jellyfin.webos", "netflix"].includes(id) &&
              !apps.some((a) => a.id === id) && (
                <form
                  key={id}
                  className="mt-3 flex gap-2"
                  onSubmit={(e) => {
                    e.preventDefault();
                    const name = String(
                      new FormData(e.currentTarget).get("shortcut"),
                    ).trim();
                    if (name) store([...saved, { id, name }]);
                  }}
                >
                  <input
                    aria-label="Gyorsgomb neve"
                    name="shortcut"
                    required
                    maxLength={60}
                    className="min-w-0 flex-1 rounded-xl bg-slate-900 p-2"
                    defaultValue={current}
                  />
                  <button className={btn}>Mentés</button>
                </form>
              )}
          </section>
        </div>
      </div>
    </div>
  );
}
