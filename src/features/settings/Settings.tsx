import { useHousehold } from "../../household";
import { MicrophonePanel } from "../microphone/MicrophonePanel";
import type { useMicrophone } from "../microphone/useMicrophone";
import { useState, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  FiBell,
  FiCheck,
  FiChevronRight,
  FiDroplet,
  FiMonitor,
  FiMic,
  FiRefreshCw,
  FiServer,
  FiUser,
  FiType,
} from "react-icons/fi";
import { useService } from "../../ServerState";
import { SessionButton } from "../../SessionGate";
import { capabilities, preview } from "../../platform";
import { useReleases } from "../calendar/Releases";
import { Avatar, avatars } from "../media/Profiles";
import { request } from "../media/library";
import type { Status } from "../server/Server";
import type { useTelevision } from "../television/useTelevision";
import { RoomField } from "./RoomField";

const colors = [
  ["teal", "Türkiz", "bg-[#46ecd5]"],
  ["sky", "Égkék", "bg-sky-300"],
  ["violet", "Ibolya", "bg-violet-300"],
  ["amber", "Borostyán", "bg-amber-300"],
  ["rose", "Rózsa", "bg-rose-300"],
] as const;
const icons = [
  ["letter", "Monogram", FiType],
  ["star", "Csillag", avatars.star],
  ["moon", "Hold", avatars.moon],
  ["film", "Film", avatars.film],
  ["music", "Zene", avatars.music],
] as const;
const link =
  "flex min-h-11 items-center gap-1 text-sm font-medium text-teal-200 hover:text-white";
function Card({
  title,
  icon,
  children,
}: {
  title: string;
  icon: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="min-w-0 rounded-3xl border border-white/10 bg-[#151f2f] p-4 sm:p-5">
      <h2 className="mb-4 flex items-center gap-2 text-lg font-semibold">
        <span className="text-teal-300">{icon}</span>
        {title}
      </h2>
      {children}
    </section>
  );
}
function Toggle({
  title,
  desc,
  checked,
  toggle,
}: {
  title: string;
  desc: string;
  checked: boolean;
  toggle: () => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-label={title}
      aria-checked={checked}
      className="flex w-full items-center justify-between gap-3 border-t border-white/10 py-4 text-left first:border-none"
      onClick={toggle}
    >
      <span>
        {title}
        <span className="mt-1 block text-sm text-slate-400">{desc}</span>
      </span>
      <span
        className={
          "flex h-6 w-11 shrink-0 items-center rounded-full p-1 " +
          (checked ? "justify-end bg-teal-300" : "bg-slate-600")
        }
      >
        <span
          className={
            "size-4 rounded-full " + (checked ? "bg-slate-950" : "bg-white")
          }
        />
      </span>
    </button>
  );
}
export function Settings({
  open,
  remote,
  room,
  rename,
  mic,
}: {
  mic: ReturnType<typeof useMicrophone>;
  open: (i: number) => void;
  remote: ReturnType<typeof useTelevision>;
  room: string;
  rename: (v: string) => void;
}) {
  const prefs = useReleases();
  const { data: account, error } = useQuery({
    queryKey: ["settings", "profile"],
    queryFn: () => request("profile"),
  });
  const {
    data,
    isFetching,
    refetch,
    error: serverError,
  } = useService<{ server?: Status; error?: string }>("jetson", true, 30000);
  const [busy, wait] = useState(false),
    [message, say] = useState("");
  const household = useHousehold();
  const active = account?.profiles?.find((p) => p.id === account.active);
  const ready = !!prefs.owner && prefs.owner === account?.active;
  async function apply(fn: () => Promise<string>) {
    wait(true);
    say("");
    try {
      say(await fn());
    } catch {
      say("A módosítást nem sikerült menteni.");
    } finally {
      wait(false);
    }
  }
  return (
    <section aria-label="Beállítások" className="w-full">
      <header className="mb-6 flex items-center gap-3 md:min-h-11">
        <h1 className="text-2xl font-semibold">Beállítások</h1>
        <span className="ml-auto rounded-full bg-slate-800 px-3 py-1 text-xs text-slate-300">
          {preview ? "Demó" : capabilities.desktop ? "Asztali app" : "Web"}
        </span>
      </header>
      <div className="grid items-start gap-4 lg:grid-cols-2">
        <div className="grid min-w-0 gap-4">
          <Card title="Profil" icon={<FiUser />}>
            {active && (
              <div className="mb-4 flex items-center gap-4">
                <Avatar profile={active} />
                <div className="min-w-0">
                  <p className="truncate text-xl font-semibold">
                    {active.name}
                  </p>
                  <p className="text-sm text-slate-400">
                    {household || "Jellyfin"}
                  </p>
                </div>
              </div>
            )}
            {(error || account?.error) && (
              <p role="alert">{account?.error || "A profil nem érhető el."}</p>
            )}
            {(account?.profiles?.length || 0) > 1 && (
              <label>
                Aktív profil
                <select
                  className="mt-2 w-full rounded-xl bg-slate-800 p-3"
                  disabled={busy}
                  value={account?.active || ""}
                  onChange={(e) => {
                    const id = e.target.value;
                    void apply(async () => {
                      const r = await request("selectProfile", { id });
                      if (r.error) return r.error;
                      window.dispatchEvent(new Event("jellyfin-profile"));
                      return "";
                    });
                  }}
                >
                  <option disabled value="">
                    Válassz profilt
                  </option>
                  {account?.profiles?.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </label>
            )}
            {ready && (
              <fieldset disabled={busy} className="flex flex-wrap gap-1">
                <legend className="mb-2 text-sm text-slate-400">
                  Profilkép
                </legend>
                {icons.map(([id, label, Icon]) => (
                  <button
                    key={id}
                    title={label}
                    aria-label={label}
                    aria-pressed={(prefs.avatar || "letter") === id}
                    className="grid size-11 place-items-center rounded-xl bg-slate-800 text-lg aria-pressed:bg-teal-300/15 aria-pressed:text-teal-200 aria-pressed:ring-1 aria-pressed:ring-inset aria-pressed:ring-teal-300"
                    onClick={() =>
                      void apply(() => prefs.appearance("avatar", id))
                    }
                  >
                    <Icon />
                  </button>
                ))}
              </fieldset>
            )}
            <button className={link + " mt-2"} onClick={() => open(2)}>
              {active ? "Médiatár megnyitása" : "Profil kapcsolása"}
              <FiChevronRight />
            </button>
            {message && (
              <p role="alert" className="text-sm text-amber-200">
                {message}
              </p>
            )}
          </Card>
          <Card title="Megjelenés" icon={<FiDroplet />}>
            <fieldset
              disabled={!ready || busy}
              className="flex flex-wrap gap-1"
            >
              <legend className="mb-1 text-sm text-slate-400">
                Kiemelőszín
              </legend>
              {colors.map(([id, label, color]) => (
                <button
                  key={id}
                  title={label}
                  aria-label={label}
                  aria-pressed={(prefs.accent || "teal") === id}
                  className="group grid size-11 place-items-center rounded-full aria-pressed:ring-2 aria-pressed:ring-inset aria-pressed:ring-white"
                  onClick={() =>
                    void apply(() => prefs.appearance("accent", id))
                  }
                >
                  <span
                    className={
                      color +
                      " grid size-8 place-items-center rounded-full text-slate-950"
                    }
                  >
                    <FiCheck className="hidden group-aria-pressed:block" />
                  </span>
                </button>
              ))}
            </fieldset>
          </Card>
          <Card title="Értesítések" icon={<FiBell />}>
            <fieldset disabled={!ready}>
              <Toggle
                title="Új megjelenések"
                desc="A kívánságlistán szereplő filmek és epizódok."
                checked={prefs.enabled}
                toggle={prefs.toggle}
              />
              <Toggle
                title="Elérhető a médiatárban"
                desc="Ha egy kívánságlistás cím bekerül a Jellyfinbe."
                checked={prefs.available}
                toggle={prefs.toggleAvailable}
              />
              <Toggle
                title="Befejezett letöltések"
                desc="Amikor egy letöltés elkészül."
                checked={prefs.downloads !== false}
                toggle={() =>
                  void prefs.notify({
                    op: "settings",
                    key: "downloads",
                    value: prefs.downloads === false,
                  })
                }
              />
              <Toggle
                title="Rendszerjelzések"
                desc="Szolgáltatáskiesés vagy 10% alatti szabad tárhely."
                checked={prefs.system !== false}
                toggle={() =>
                  void prefs.notify({
                    op: "settings",
                    key: "system",
                    value: prefs.system === false,
                  })
                }
              />
            </fieldset>
            {prefs.note && (
              <p role="status" className="text-sm text-amber-200">
                {prefs.note}
              </p>
            )}
          </Card>
        </div>
        <div className="grid min-w-0 gap-4">
          <Card title="Eszközök" icon={<FiMonitor />}>
            <RoomField room={room} rename={rename} />
            <div className="flex items-center justify-between">
              <label htmlFor="settings-tv">Kiválasztott tévé</label>
              <button
                aria-label="Tévék keresése"
                className="grid size-11 place-items-center text-teal-200"
                disabled={remote.scanning || !!remote.busy}
                onClick={remote.refresh}
              >
                <FiRefreshCw
                  className={remote.scanning ? "animate-spin" : ""}
                />
              </button>
            </div>
            <select
              id="settings-tv"
              className="w-full rounded-xl border border-slate-600 bg-slate-800 p-3"
              disabled={remote.scanning || !!remote.busy}
              value={remote.selected?.id || ""}
              onChange={(e) => remote.setId(e.target.value)}
            >
              <option disabled value="">
                {remote.devices.length
                  ? "Válassz tévét"
                  : "Nincs elérhető tévé"}
              </option>
              {remote.devices.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name} · {d.ip}
                </option>
              ))}
            </select>
            <button className={link} onClick={() => open(1)}>
              TV
              <FiChevronRight />
            </button>
            {!preview && !capabilities.desktop && (
              <div className="flex items-center border-t border-white/10 pt-2">
                Bejelentkezett eszközök
                <SessionButton />
              </div>
            )}
          </Card>
          {capabilities.microphone && (
            <Card title="Mikrofon" icon={<FiMic />}>
              <MicrophonePanel {...mic} />
            </Card>
          )}
          <Card title="Szolgáltatások" icon={<FiServer />}>
            {data?.server?.services.map((s) => (
              <div
                key={s.name}
                className="flex items-center justify-between gap-2 border-b border-white/10 py-3"
              >
                {s.name}
                <span className={s.online ? "text-teal-200" : "text-slate-400"}>
                  {s.online ? "Elérhető" : "Nem elérhető"}
                </span>
              </div>
            ))}
            {serverError ? (
              <p role="status" className="text-sm text-amber-200">
                {data?.server ? "Korábbi adatok. " : ""}
                {serverError.message}
              </p>
            ) : (
              !data?.server && (
                <p className="text-slate-400">
                  {isFetching ? "Kapcsolódás…" : "Nincs szerveradat."}
                </p>
              )
            )}
            <div className="mt-2 flex items-center justify-between">
              <button className={link} onClick={() => open(5)}>
                Szerver állapota
                <FiChevronRight />
              </button>
              <button
                aria-label="Szolgáltatások frissítése"
                className="grid size-11 place-items-center text-teal-200"
                disabled={isFetching}
                onClick={() => void refetch()}
              >
                <FiRefreshCw className={isFetching ? "animate-spin" : ""} />
              </button>
            </div>
          </Card>
        </div>
      </div>
    </section>
  );
}
