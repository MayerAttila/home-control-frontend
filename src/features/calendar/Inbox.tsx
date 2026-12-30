import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useQueryClient } from "@tanstack/react-query";
import { useSyncExternalStore } from "react";
import {
  FiBell,
  FiCalendar,
  FiCheck,
  FiCheckCircle,
  FiCircle,
  FiDownload,
  FiFilm,
  FiHardDrive,
  FiServer,
  FiSettings,
  FiX,
} from "react-icons/fi";
import { useReleases, type Notice } from "./Releases";
import type { Item } from "../downloads/Downloads";
import type { Status } from "../server/Server";
import type { Reply } from "../media/library";
import { useService } from "../../ServerState";
import { preview } from "../../platform";

const desktopWidth = window.matchMedia("(min-width: 48rem)");
function watchWidth(update: () => void) {
  desktopWidth.addEventListener("change", update);
  return () => desktopWidth.removeEventListener("change", update);
}
const kinds = {
  enabled: ["Új megjelenés", FiCalendar, 4],
  available: ["Elérhető a médiatárban", FiFilm, 2],
  downloads: ["Letöltés kész", FiDownload, 3],
  service: ["Nem elérhető", FiServer, 5],
  storage: ["Kevés a szabad hely", FiHardDrive, 5],
} as const;
type Signal = { kind: string; id: string; active: boolean; title?: string };
function useSignals() {
  const { owner, notify } = useReleases();
  const server = useService<{ server?: Status; error?: string }>(
    "jetson",
    !!owner && !preview,
    60000,
  );
  // Subscribe to existing queries without triggering a second scan or transfer request.
  const client = useQueryClient();
  const subscribe = client.getQueryCache().subscribe;
  const storage = useSyncExternalStore(subscribe, () =>
    client.getQueryData<Reply>(["library", "storage"]),
  );
  const transfers = useSyncExternalStore(subscribe, () =>
    client.getQueryData<{ items?: Item[] }>(["transfers"]),
  );
  const seen = useRef(new Map<string, boolean>());
  const send = useRef(notify);
  send.current = notify;
  useEffect(() => {
    if (!owner || preview) return;
    const changes: Signal[] = [];
    function track(c: Signal) {
      const key = c.kind + ":" + c.id;
      if (seen.current.get(key) === c.active) return;
      seen.current.set(key, c.active);
      changes.push(c);
    }
    const s = server.data?.server;
    if (s && !server.error) {
      track({ kind: "service", id: "Monitor", active: false });
      for (const svc of s.services)
        if (["Jellyfin", "qBittorrent", "Seerr"].includes(svc.name))
          track({ kind: "service", id: svc.name, active: !svc.online });
      if (s.total > 0)
        track({
          kind: "storage",
          id: "Jetson",
          active: s.free / s.total < 0.1,
        });
    } else if (server.error && seen.current.has("service:Monitor"))
      track({ kind: "service", id: "Monitor", active: true });
    const disks = storage?.disks?.filter((d) => d.total > 0);
    if (disks?.length)
      track({
        kind: "storage",
        id: "Médiatár",
        active: disks.some((d) => d.free / d.total < 0.1),
      });
    for (const item of transfers?.items || []) {
      if (
        !/^[a-f0-9]{40}(?:[a-f0-9]{24})?$/i.test(item.hash) ||
        ["offline", "unknown", "disk"].includes(item.flow?.stage || "") ||
        /checking|error|missingFiles|unknown|moving/i.test(item.state)
      )
        continue;
      track({
        kind: "downloads",
        id: item.hash.toLowerCase(),
        active:
          item.flow && item.flow.stage !== "unmanaged"
            ? item.flow.stage === "ready"
            : item.progress >= 1,
        title: (
          (item.flow?.stage === "ready" ? "Nézhető a Jellyfinben · " : "") +
          item.name
        ).slice(0, 200),
      });
    }
    for (let i = 0; i < changes.length; i += 100) {
      const group = changes.slice(i, i + 100);
      void send.current({ op: "observe", changes: group }).then((error) => {
        if (error)
          for (const c of group) seen.current.delete(c.kind + ":" + c.id);
      });
    }
  }, [
    owner,
    server.data,
    server.error,
    server.dataUpdatedAt,
    storage,
    transfers,
  ]);
}
const action =
  "grid size-11 shrink-0 place-items-center rounded-xl text-slate-400 hover:bg-white/5 hover:text-teal-200";
export function Inbox({
  target,
  inset,
  open,
}: {
  target: HTMLElement | null;
  inset: boolean;
  open: (tab: number) => void;
}) {
  useSignals();
  const { owner, inbox, alerts, notify, note, openSaved, loading } =
    useReleases();
  const dialog = useRef<HTMLDialogElement>(null);
  const [onlyUnread, filter] = useState(false);
  const rows: Notice[] = inbox || alerts;
  const unread = rows.filter((a) => !a.read);
  const list = onlyUnread ? unread : rows;
  const mark = (keys: string[], read = true) =>
    void notify({ op: "read", keys, read });
  function go(tab: number) {
    dialog.current?.close();
    open(tab);
  }
  const wide = useSyncExternalStore(watchWidth, () => desktopWidth.matches);
  const trigger = (
    <button
      aria-label="Értesítések"
      aria-haspopup="dialog"
      title="Értesítések"
      className="relative grid size-11 shrink-0 place-items-center rounded-full border border-white/10 bg-[#151f2f] text-slate-200 shadow-sm hover:bg-slate-700 hover:text-teal-200"
      onClick={() => dialog.current?.showModal()}
    >
      <FiBell className="size-5 shrink-0" />
      {!!unread.length && (
        <span
          className="absolute -right-1 -top-1 min-w-5 rounded-full bg-teal-300 px-1 text-center text-xs font-bold leading-5 text-slate-950"
          aria-live="polite"
        >
          {unread.length > 99 ? "99+" : unread.length}
        </span>
      )}
    </button>
  );
  return (
    <>
      {wide ? (
        <div
          className={
            inset
              ? "absolute right-4 top-4 z-10"
              : "absolute right-0 top-0 z-10"
          }
        >
          {trigger}
        </div>
      ) : (
        target && createPortal(trigger, target)
      )}
      <dialog
        ref={dialog}
        aria-label="Értesítési központ"
        className="m-auto md:mr-6 md:mt-20 md:ml-auto md:mb-auto md:max-h-[calc(100dvh-6rem)] max-h-[86dvh] w-[min(94vw,480px)] max-w-full overflow-y-auto rounded-3xl border border-white/10 bg-[#151f2f] text-slate-100 shadow-2xl backdrop:bg-black/60"
        onClick={(e) => {
          if (e.target === dialog.current) dialog.current.close();
        }}
      >
        <div className="sticky top-0 z-10 border-b border-white/10 bg-[#151f2f] p-3 sm:px-5">
          <header className="flex items-center">
            <h2 className="mr-auto text-lg font-semibold">Értesítések</h2>
            <button
              className={action}
              aria-label="Értesítési beállítások"
              onClick={() => go(6)}
            >
              <FiSettings />
            </button>
            <button
              className={action}
              aria-label="Értesítések bezárása"
              onClick={() => dialog.current?.close()}
            >
              <FiX />
            </button>
          </header>
          <div className="mt-1 flex flex-wrap items-center gap-1">
            {[false, true].map((flag) => (
              <button
                key={String(flag)}
                aria-pressed={onlyUnread === flag}
                className="min-h-11 rounded-xl px-3 text-sm text-slate-400 aria-pressed:bg-teal-300/10 aria-pressed:text-teal-200"
                onClick={() => filter(flag)}
              >
                {flag ? "Olvasatlan · " + unread.length : "Mind"}
              </button>
            ))}
            <button
              title="Mind olvasottnak jelölése"
              aria-label="Mind olvasottnak jelölése"
              className={action + " ml-auto"}
              disabled={!unread.length}
              onClick={() => mark(unread.map((a) => a.key))}
            >
              <FiCheckCircle />
            </button>
          </div>
        </div>
        <div className="px-3 sm:px-5">
          {list.map((a) => {
            const [label, Icon, tab] = kinds[a.kind];
            return (
              <div
                key={a.key}
                className="flex items-center gap-1 border-b border-white/10 last:border-none"
              >
                <button
                  className="flex min-w-0 flex-1 items-center gap-3 py-4 text-left"
                  onClick={() => {
                    if (!a.read) mark([a.key]);
                    if (a.kind === "enabled") {
                      dialog.current?.close();
                      openSaved();
                      return;
                    }
                    go(
                      a.kind === "storage" && a.title === "Médiatár" ? 2 : tab,
                    );
                  }}
                >
                  <span
                    className={
                      "grid size-10 shrink-0 place-items-center rounded-xl " +
                      (a.read
                        ? "bg-slate-800 text-slate-400"
                        : "bg-teal-300/10 text-teal-200")
                    }
                  >
                    <Icon className="size-5" />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-xs text-slate-400">
                      {label}
                    </span>
                    <span
                      className={
                        "my-1 block break-words text-sm " +
                        (a.read ? "text-slate-400" : "font-semibold")
                      }
                    >
                      {a.title}
                    </span>
                    <time className="block text-xs text-slate-400">
                      {a.at
                        ? new Date(a.at).toLocaleString("hu-HU", {
                            month: "short",
                            day: "numeric",
                            hour: "2-digit",
                            minute: "2-digit",
                          })
                        : a.day}
                    </time>
                  </span>
                </button>
                <button
                  aria-label={
                    (a.read ? "Olvasatlannak" : "Olvasottnak") +
                    " jelölés – " +
                    a.title
                  }
                  className={action}
                  onClick={() => mark([a.key], !a.read)}
                >
                  {a.read ? (
                    <FiCheck />
                  ) : (
                    <FiCircle className="size-3 fill-teal-300 text-teal-300" />
                  )}
                </button>
              </div>
            );
          })}
          {!list.length && (
            <div className="grid justify-items-center gap-3 py-10 text-center text-sm text-slate-400">
              <FiBell className="size-7" />
              {!owner
                ? loading
                  ? "Betöltés…"
                  : "Kapcsolj Jellyfin-profilt az értesítésekhez."
                : onlyUnread
                  ? "Nincs olvasatlan értesítés."
                  : "Még nincs értesítés."}
              {!owner && !loading && (
                <button className="text-teal-200" onClick={() => go(2)}>
                  Médiatár megnyitása
                </button>
              )}
            </div>
          )}
          {note && (
            <p role="status" className="pb-3 text-sm text-amber-200">
              {note}
            </p>
          )}
          {rows.length > unread.length && !onlyUnread && (
            <button
              className="min-h-12 w-full text-sm text-slate-400 hover:text-white"
              onClick={() => void notify({ op: "clearRead" })}
            >
              Olvasottak törlése
            </button>
          )}
        </div>
      </dialog>
    </>
  );
}
