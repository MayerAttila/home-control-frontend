import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useQueryClient } from "@tanstack/react-query";
import { useSyncExternalStore } from "react";
import {
  FiCalendar,
  FiDownload,
  FiFilm,
  FiHardDrive,
  FiServer,
  FiX,
} from "react-icons/fi";
import { useReleases, type Notice } from "./Releases";
import type { Item } from "../downloads/Downloads";
import type { Status } from "../server/Server";
import type { Reply } from "../media/library";
import { useService } from "../../ServerState";
import { capabilities, preview } from "../../platform";

const kinds = {
  enabled: ["Új megjelenés", FiCalendar, 4],
  available: ["Elérhető a Jellyfinben", FiFilm, 2],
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
type Open = (tab: number) => void;

const mobile = window.matchMedia("(max-width: 47.999rem)");
function subscribeWidth(change: () => void) {
  mobile.addEventListener("change", change);
  return () => mobile.removeEventListener("change", change);
}

export function Inbox({ open }: { open: Open }) {
  useSignals();
  const narrow = useSyncExternalStore(subscribeWidth, () => mobile.matches);
  const { owner, inbox, alerts } = useReleases();
  const rows: Notice[] = inbox ?? alerts;
  const unread = rows.filter((a) => !a.read);
  // New notices are prepended. Keep the oldest visible until dismissed.
  const current = unread.at(-1);
  if (!current || !owner) return null;
  const toast = (
    <Toast
      key={owner + ":" + current.key}
      notice={current}
      remaining={unread.length - 1}
      open={open}
    />
  );
  return narrow && !capabilities.desktop
    ? toast
    : createPortal(toast, document.body);
}

function Toast({
  notice,
  remaining,
  open,
}: {
  notice: Notice;
  remaining: number;
  open: Open;
}) {
  const { notify, openSaved } = useReleases();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [label, Icon, tab] = kinds[notice.kind];
  const warning = notice.kind === "storage" || notice.kind === "service";
  async function close() {
    setBusy(true);
    try {
      setError(await notify({ op: "read", keys: [notice.key], read: true }));
    } catch {
      setError("Nem sikerült menteni a bezárást. Próbáld újra.");
    } finally {
      setBusy(false);
    }
  }
  function visit() {
    void close();
    if (notice.kind === "enabled") return openSaved();
    open(notice.kind === "storage" && notice.title === "Médiatár" ? 2 : tab);
  }
  return (
    <section
      aria-label="Értesítés"
      className={
        "w-96 max-w-[calc(100vw-2rem)] rounded-2xl shadow-2xl shadow-black/50 motion-safe:transition motion-safe:starting:-translate-y-2 motion-safe:starting:opacity-0 " +
        (capabilities.desktop
          ? "fixed right-4 bottom-4 z-[80]"
          : "relative mx-auto mt-5 mb-4 md:fixed md:right-4 md:bottom-4 md:z-[80] md:m-0")
      }
    >
      {remaining > 1 && (
        <div
          aria-hidden="true"
          data-toast-layer=""
          className="pointer-events-none absolute inset-x-7 -top-4 h-10 rounded-2xl border border-white/10 bg-[#202d40]"
        />
      )}
      {remaining > 0 && (
        <div
          aria-hidden="true"
          data-toast-layer=""
          className="pointer-events-none absolute inset-x-3.5 -top-2 h-10 rounded-2xl border border-white/15 bg-[#29394e] shadow-[0_-3px_8px_#0003]"
        />
      )}
      <div className="relative flex items-start rounded-2xl border border-white/10 bg-[#151f2f] p-1 text-slate-100 shadow-[0_-3px_10px_#0004]">
        <div className="min-w-0 flex-1" role="status">
          <button
            disabled={busy}
            onClick={visit}
            className="flex w-full items-start gap-3 rounded-xl p-3 text-left hover:bg-white/5"
          >
            <span
              className={
                "grid size-9 shrink-0 place-items-center rounded-xl " +
                (warning
                  ? "bg-amber-400/10 text-amber-300"
                  : "bg-teal-400/10 text-teal-300")
              }
            >
              <Icon size={18} />
            </span>
            <span className="min-w-0 text-sm">
              <strong className="block font-semibold">{label}</strong>
              <span className="mt-1 block text-slate-300 [overflow-wrap:anywhere]">
                {notice.title}
              </span>
            </span>
          </button>
          {error && (
            <p role="alert" className="px-3 pb-2 text-sm text-red-300">
              {error}
            </p>
          )}
        </div>
        <button
          aria-label="Értesítés bezárása"
          disabled={busy}
          onClick={close}
          className="grid size-11 shrink-0 place-items-center rounded-xl text-slate-400 hover:bg-white/10 hover:text-white disabled:opacity-50"
        >
          <FiX size={18} />
        </button>
      </div>
    </section>
  );
}
