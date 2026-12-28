import { useEffect, useState } from "react";
import { FiPause, FiPlay, FiRefreshCw, FiX } from "react-icons/fi";
import { request, button, size } from "../media/library";
import { PlayButtons } from "../media/Playback";
import { api, type Job } from "./api";
function duration(n?: number) {
  if (n == null || n < 0) return "–";
  return n >= 3600
    ? Math.floor(n / 3600) + " ó " + Math.floor((n % 3600) / 60) + " p"
    : n >= 60
      ? Math.floor(n / 60) + " p"
      : Math.ceil(n) + " mp";
}
const stages: Record<string, string> = {
  pending: "Visszaigazolásra vár",
  accepted: "Még nincs beolvasva",
  scanning: "Jellyfin beolvasás",
  unmatched: "Nem sikerült azonosítani",
  failed: "Jellyfin nem elérhető",
  ready: "Lejátszható",
};
function Play({ job }: { job: Job }) {
  const [id, set] = useState("");
  useEffect(() => {
    let active = true;
    async function find() {
      const media = job.media;
      if (!media) return;
      const r: { links?: Record<string, string>; error?: string } =
        await request("discoverIds");
      const series = r.links?.[media.id];
      if (!series) return;
      if (media.episode != null) {
        const inv: { episodeIds?: Record<string, string>; error?: string } =
          await request("seriesInventory", { id: series });
        if (active)
          set(inv.episodeIds?.[media.season + ":" + media.episode] || "");
      } else if (active) set(series);
    }
    void find();
    return () => {
      active = false;
    };
  }, [job.id]);
  if (!id)
    return (
      <span className="text-xs text-slate-400">
        A lejátszáshoz csatlakozz a megfelelő Jellyfinhez.
      </span>
    );
  return job.media?.season != null && !job.media.episode ? (
    <button className={button} onClick={() => request("web", { id })}>
      Évad megnyitása ↗
    </button>
  ) : (
    <PlayButtons id={id} compact />
  );
}
export function ReleaseJobs({
  visible,
  focus,
}: {
  visible: boolean;
  focus: string;
}) {
  const [rows, list] = useState<Job[]>([]),
    [demo, preview] = useState(false),
    [error, warn] = useState(""),
    [busy, wait] = useState(""),
    [revision, refresh] = useState(0);
  useEffect(() => {
    if (!visible) return;
    let active = true,
      pending = false;
    async function load() {
      if (pending || document.hidden) return;
      pending = true;
      const r = await api("jobs");
      pending = false;
      if (active) {
        warn(r.error || "");
        preview(!!r.demo);
        if (r.jobs) list(r.jobs);
      }
    }
    void load();
    const timer = setInterval(load, 5000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [visible, revision, focus]);
  const found = rows.some((j) => j.id === focus);
  useEffect(() => {
    if (found && visible)
      document
        .getElementById("job-" + focus)
        ?.scrollIntoView({ block: "center" });
  }, [found, focus, visible]);
  async function send(id: string, action: string) {
    wait(id);
    const r = await api("control", { id, action });
    wait("");
    if (r.error) warn(r.error);
    else refresh((n) => n + 1);
  }
  if (!rows.length && !error) return null;
  return (
    <section className="space-y-3">
      <h2 className="font-semibold">
        Adatlapról indítva{" "}
        {demo && (
          <span className="ml-2 text-sm text-amber-200">
            Demó · szimulált adatok
          </span>
        )}
      </h2>
      {error && (
        <p role="alert" className="text-rose-300">
          {error}
        </p>
      )}
      {rows.map((j) => {
        const paused = /^(stopped|paused)/.test(j.state || "");
        const active = j.state && !paused;
        const phase = !j.state
          ? "Nincs kapcsolat"
          : paused
            ? "Szünetel"
            : /error|missingFiles/i.test(j.state)
              ? "Hiba"
              : j.state === "moving"
                ? "Áthelyezés"
                : j.state.startsWith("queued")
                  ? "Sorban"
                  : j.state.startsWith("checking")
                    ? "Ellenőrzés"
                    : j.progress === 1
                      ? "Seedelés alatt"
                      : j.state === "stalledDL"
                        ? "Várakozás"
                        : "Letöltés";
        return (
          <article
            id={"job-" + j.id}
            key={j.id}
            className={
              "space-y-3 rounded-2xl border bg-[#151f2f] p-4 " +
              (focus === j.id ? "border-teal-300" : "border-white/10")
            }
          >
            <header className="flex items-center gap-2">
              <h3 className="min-w-0 flex-1 break-all font-medium">{j.name}</h3>
              {j.state && (
                <button
                  className={button}
                  aria-label={active ? "Szüneteltetés" : "Folytatás"}
                  disabled={!!busy}
                  onClick={() => send(j.id, active ? "stop" : "start")}
                >
                  {active ? <FiPause /> : <FiPlay />}
                </button>
              )}
              {demo && (
                <button
                  className={button}
                  aria-label="Próba eltávolítása"
                  onClick={() => send(j.id, "clear")}
                >
                  <FiX />
                </button>
              )}
            </header>
            <div className="flex flex-wrap gap-3 text-sm text-slate-300">
              <span>{phase}</span>
              <span className="text-teal-300">
                {stages[j.stage] || j.stage}
              </span>
              <span className="ml-auto">
                {j.progress != null ? Math.floor(j.progress * 100) + "%" : "–"}
              </span>
            </div>
            <div className="h-1.5 overflow-hidden rounded-full bg-slate-700">
              <div
                className="h-full bg-teal-300"
                style={{ width: 100 * (j.progress || 0) + "%" }}
              />
            </div>
            <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-400">
              <span>{j.target === "movies" ? "Filmek" : "Sorozatok"}</span>
              {j.size != null && <span>{size(j.size)}</span>}
              {j.dlspeed != null && <span>↓ {size(j.dlspeed)}/s</span>}
              {j.upspeed != null && <span>↑ {size(j.upspeed)}/s</span>}
              {j.eta != null && j.eta < 8640000 && j.progress !== 1 && (
                <span>Hátra {duration(j.eta)}</span>
              )}
              {j.uploaded != null && <span>Feltöltve {size(j.uploaded)}</span>}
              {j.ratio != null && j.ratio >= 0 && (
                <span>Arány {j.ratio.toFixed(2)}</span>
              )}
              {j.seeding_time != null && (
                <span>Seed {duration(j.seeding_time)}</span>
              )}
            </div>
            {["failed", "unmatched"].includes(j.stage) && (
              <button
                className={button}
                disabled={!!busy}
                onClick={() => send(j.id, "refresh")}
              >
                <FiRefreshCw />
                Beolvasás újra
              </button>
            )}
            {!demo && j.stage === "ready" && <Play job={j} />}
          </article>
        );
      })}
    </section>
  );
}
