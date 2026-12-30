import { capabilities } from "../../platform";
import { useService } from "../../ServerState";
import { BatchEditor } from "./BatchEditor";
import { useState } from "react";
import { FiFolder, FiHardDrive, FiUpload, FiRefreshCw } from "react-icons/fi";
import { button, request, size, type Choice, type Reply } from "./library";

export function Storage({
  refresh,
  visible,
}: {
  visible: boolean;
  refresh: () => void;
}) {
  const {
    data: stats = {},
    error,
    refetch,
  } = useService<Reply>("storage", visible, false);
  const read = () => void refetch();
  const [choices, select] = useState<Choice[]>([]);
  const [busy, work] = useState(false);
  const [note, say] = useState("");
  const [expanded, expand] = useState(false);
  const folders = stats.folders || [];
  async function pick(action: "pick" | "pickFolder") {
    work(true);
    say("");
    const result = await request(action);
    if (result.error) say(result.error);
    if (result.choices) select(result.choices);
    work(false);
  }
  if (stats.readOnly && !folders.length && !error) return null;
  return (
    <section className="space-y-3 rounded-2xl border border-white/10 bg-[#151f2f] p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          className="flex items-center gap-2 font-semibold"
          aria-expanded={expanded}
          onClick={() => expand(!expanded)}
        >
          <FiHardDrive className="text-teal-300" />
          Médiatár
          {folders.length > 0 &&
            " · " + size(folders.reduce((sum, f) => sum + (f.bytes || 0), 0))}
        </button>
        <div className="flex flex-wrap gap-2">
          <button
            title="Tárhely frissítése"
            aria-label="Tárhely frissítése"
            className={button}
            onClick={read}
          >
            <FiRefreshCw />
          </button>
          {capabilities.upload && !stats.readOnly && (
            <button
              id="library-import"
              className="flex items-center gap-2 rounded-xl bg-teal-300 px-3 py-2 text-sm font-semibold text-slate-950 hover:bg-teal-200"
              onClick={() => pick("pick")}
              title="Több fájlt is kijelölhetsz a Ctrl vagy a Shift segítségével"
              disabled={busy || !folders.length || choices.length > 0}
            >
              <FiUpload />
              Importálás
            </button>
          )}
          {capabilities.localFolders && !stats.readOnly && (
            <button
              className={button}
              disabled={busy || !folders.length || choices.length > 0}
              onClick={() => pick("pickFolder")}
              title="Mappa és almappák importálása"
            >
              <FiFolder />
              Mappa
            </button>
          )}
        </div>
      </div>
      {stats.disks?.map((d) => (
        <div key={d.drive}>
          <div className="mb-2 flex flex-wrap justify-between gap-1 text-xs text-slate-300">
            <span>
              {d.drive} · {size(d.total)} összesen
            </span>
            <span>
              {Math.round((100 * (d.total - d.free)) / d.total)}% foglalt ·{" "}
              {size(d.free)} szabad
            </span>
          </div>
          <div
            className="flex h-2 overflow-hidden rounded-full bg-slate-700"
            title="Egyéb foglalt terület · médiatár · szabad hely"
          >
            <div
              className="bg-slate-500"
              style={{
                width:
                  Math.max(0, (100 * (d.total - d.free - d.used)) / d.total) +
                  "%",
              }}
            />
            <div
              className="bg-teal-300"
              style={{ width: (100 * d.used) / d.total + "%" }}
            />
          </div>
        </div>
      ))}
      {expanded &&
        folders.map((f) => (
          <div className="flex justify-between gap-2 text-sm" key={f.location}>
            <span className="min-w-0 break-all">
              {f.name} · {f.location}
            </span>
            <span className="shrink-0">
              {f.unavailable ? "Nem elérhető" : size(f.bytes || 0)}
            </span>
          </div>
        ))}
      {error && <p className="text-sm text-amber-200">{error.message}</p>}
      {choices.length > 0 && (
        <BatchEditor
          managed={!!stats.managed}
          choices={choices}
          folders={folders}
          busy={busy}
          working={work}
          clear={() => select([])}
          finish={(note) => {
            say(note);
            void read();
            refresh();
          }}
        />
      )}
      {busy && !choices.length && <p role="status">Fájlok keresése…</p>}
      {note && (
        <p role="status" className="text-sm text-teal-100">
          {note}
        </p>
      )}
    </section>
  );
}
