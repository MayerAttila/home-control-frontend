import { useState } from "react";
import {
  FiCheckCircle,
  FiChevronDown,
  FiRefreshCw,
  FiAlertCircle,
} from "react-icons/fi";
import { api } from "../releases/api";
import { CastButton } from "../media/Playback";
import type { Item } from "./Downloads";

const labels = {
  downloading: "Letöltés folyamatban",
  processing: "Rendezésre vár",
  scanning: "Jellyfin beolvasásra vár",
  ready: "Nézhető",
  missing: "Hiányzó médiatári fájl",
  error: "Hibás vagy hiányzó forrás",
  disk: "A médiameghajtó nem elérhető",
  conflict: "Már van másik fájl ezen a néven",
  invalid: "A kiadás nem azonosítható egyértelműen",
  unknown: "A fájlok nem ellenőrizhetők",
  offline: "A Jellyfin-adatbázis nem elérhető",
  unmanaged: "Nincs feldolgozható videó",
};
export type Details = {
  uploaded?: number;
  ratio?: number;
  seeding_time?: number;
  eta?: number;
  trackers?: { host: string; status: number; dns: boolean }[] | null;
  flow?: {
    stage: keyof typeof labels;
    total?: number;
    linked?: number;
    retry?: boolean;
    playable?: { id: string; season?: number; episode?: number }[];
  };
};
export function attention(i: Item) {
  return (
    !!i.flow &&
    [
      "error",
      "disk",
      "conflict",
      "missing",
      "invalid",
      "unknown",
      "offline",
    ].includes(i.flow.stage)
  );
}
function time(n: number) {
  if (n < 60) return n + " mp";
  const minutes = Math.floor(n / 60),
    hours = Math.floor(minutes / 60);
  return hours ? hours + " ó " + (minutes % 60) + " p" : minutes + " p";
}
export function TransferDetails({
  item: i,
  format,
  refresh,
}: {
  item: Item;
  format: (n: number) => string;
  refresh: () => void;
}) {
  const [picked, pick] = useState("");
  const [busy, wait] = useState(false);
  const [message, tell] = useState("");
  const flow = i.flow,
    stage = flow?.stage,
    ready = stage === "ready";
  const videos = flow?.playable || [];
  const video = videos.find((v) => v.id === picked) || videos[0];
  const trackers = i.trackers,
    working = trackers?.filter((t) => t.status === 2).length;
  async function retry() {
    wait(true);
    tell("");
    try {
      const result = await api("control", { id: i.hash, action: "refresh" });
      tell(
        result.error ||
          "A rendezés lefutott. A Jellyfin beolvasása eltarthat néhány percig.",
      );
      refresh();
    } finally {
      wait(false);
    }
  }
  if (!flow && i.uploaded == null) return null;
  return (
    <div className="mt-3 space-y-3 border-t border-white/5 pt-3 text-xs">
      {flow && (
        <div className="flex flex-wrap items-center gap-x-2 gap-y-2 text-slate-400">
          <span className={i.progress === 1 ? "text-teal-300" : "text-sky-300"}>
            {i.progress === 1 ? "Letöltve" : "Letöltés"}
          </span>
          <span aria-hidden>›</span>
          <span
            className={
              ready || stage === "scanning"
                ? "text-teal-300"
                : stage === "processing"
                  ? "text-sky-300"
                  : ""
            }
          >
            Feldolgozás
          </span>
          <span aria-hidden>›</span>
          <span
            className={
              ready
                ? "text-teal-300"
                : stage === "scanning"
                  ? "text-sky-300"
                  : ""
            }
          >
            Jellyfin
            {flow.total != null && flow.playable
              ? " " + videos.length + "/" + flow.total
              : ""}
          </span>
          <span
            className={
              "inline-flex items-center gap-1.5 rounded-md px-2 py-1 font-medium " +
              (ready
                ? "bg-teal-300/10 text-teal-200"
                : attention(i)
                  ? "bg-amber-300/10 text-amber-200"
                  : "bg-sky-300/10 text-sky-200")
            }
          >
            {ready ? (
              <FiCheckCircle />
            ) : attention(i) ? (
              <FiAlertCircle />
            ) : null}
            {stage === "downloading" && i.progress === 1
              ? "Ellenőrzésre vár"
              : stage === "downloading" && /paused|stopped/.test(i.state)
                ? "Szünetel"
                : labels[flow.stage]}
            {flow.linked != null && " · " + flow.linked + "/" + flow.total}
          </span>
          {flow.retry && (
            <button
              className="flex items-center gap-1 rounded-lg bg-slate-700 px-3 py-2 text-slate-100"
              disabled={busy}
              onClick={retry}
            >
              <FiRefreshCw className={busy ? "animate-spin" : ""} />
              Rendezés újra
            </button>
          )}
          {message && !ready && (
            <span role="status" className="w-full text-amber-200">
              {message}
            </span>
          )}
        </div>
      )}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-slate-400 tabular-nums">
        {i.progress < 1 && !!i.eta && i.eta > 0 && i.eta < 8640000 && (
          <span>
            Hátra <b className="text-slate-200">{time(i.eta)}</b>
          </span>
        )}
        {i.seeding_time != null && i.progress === 1 && (
          <span>
            Seedidő <b className="text-slate-200">{time(i.seeding_time)}</b>
          </span>
        )}
        {i.uploaded != null && (
          <span>
            Feltöltve <b className="text-slate-200">{format(i.uploaded)}</b>
          </span>
        )}
        {i.ratio != null && i.ratio >= 0 && (
          <span>
            Arány{" "}
            <b className="text-slate-200">
              {i.ratio.toLocaleString("hu-HU", { maximumSignificantDigits: 3 })}
            </b>
          </span>
        )}
        {i.state === "stalledUP" && <span>Feltöltésre kész</span>}
        {trackers === null && <span>Trackeradat nem érhető el</span>}
        {!!trackers?.length && (
          <details className="group min-w-0">
            <summary
              className={
                "flex cursor-pointer list-none items-center gap-1 " +
                (trackers.some((t) => t.status === 4)
                  ? "text-amber-200"
                  : "text-slate-300")
              }
            >
              Tracker · {working}/{trackers.length} működik{" "}
              <FiChevronDown className="group-open:rotate-180" />
            </summary>
            <div className="mt-2 space-y-2 rounded-lg bg-slate-950/40 p-3">
              {trackers.map((t, k) => (
                <div key={k} className="flex flex-wrap justify-between gap-2">
                  <span className="break-all">{t.host}</span>
                  <span
                    className={
                      t.status === 2
                        ? "text-teal-300"
                        : t.status === 4
                          ? "text-amber-200"
                          : ""
                    }
                  >
                    {t.dns
                      ? "DNS-hiba"
                      : ["Letiltva", "Várakozik", "Működik", "Frissül", "Hiba"][
                          t.status
                        ] || "Ismeretlen"}
                  </span>
                </div>
              ))}
            </div>
          </details>
        )}
      </div>
      {video && (
        <div className="flex flex-wrap items-center gap-2">
          {videos.length > 1 && (
            <select
              aria-label="Lejátszandó rész"
              className="rounded-lg border border-slate-600 bg-slate-900 px-2 py-2 text-sm"
              value={video.id}
              onChange={(e) => pick(e.target.value)}
            >
              {videos.map((v, k) => (
                <option key={v.id} value={v.id}>
                  {v.season != null ? v.season + ". évad · " : ""}
                  {v.episode ?? k + 1}. rész
                </option>
              ))}
            </select>
          )}
          <CastButton key={video.id} id={video.id} />
        </div>
      )}
    </div>
  );
}
