import { useState } from "react";
import { FiX } from "react-icons/fi";
import {
  type Choice,
  type Folder,
  type Reply,
  request,
  input,
  button,
  size,
} from "./library";
type Row = Choice & { location: string };
export function BatchEditor({
  managed,
  choices,
  folders,
  clear,
  finish,
  working,
  busy,
}: {
  managed: boolean;
  choices: Choice[];
  folders: Folder[];
  clear: () => void;
  finish: (note: string) => void;
  working: (flag: boolean) => void;
  busy: boolean;
}) {
  const [rows, set] = useState<Row[]>(() =>
    choices.map((c) => ({
      ...c,
      location:
        folders.find((f) => f.type === c.type && !f.unavailable)?.location ||
        "",
    })),
  );
  const [paths, preview] = useState<Reply["paths"]>();
  const [message, say] = useState("");

  const first = rows.find((r) => r.type !== "music");
  const [title, name] = useState(first?.title || ""),
    [season, changeSeason] = useState(String(first?.season ?? 1)),
    [start, changeStart] = useState(String(first?.episode ?? 1));
  const series = folders.find((f) => f.type === "tvshows" && !f.unavailable);
  function patch(key: string, data: Partial<Row>) {
    set(rows.map((r) => (r.key === key ? { ...r, ...data } : r)));
    say("");
  }
  function apply(number: boolean) {
    let next = Number(start);
    set(
      rows.map((r) =>
        r.type === "music"
          ? r
          : {
              ...r,
              title: title.trim(),
              location: series!.location,
              ...(number ? { season: Number(season), episode: next++ } : {}),
            },
      ),
    );
    say("");
  }
  async function submit() {
    working(true);
    say("");
    const r = await request(paths ? "import" : "preview", { rows, paths });

    working(false);
    if (r.error) {
      say(r.error);
      preview(undefined);
      return;
    }
    if (r.paths) preview(r.paths);
    if (r.finished) {
      const completed = new Set(r.finished);
      const left = rows.filter((row) => !completed.has(row.key));
      preview(undefined);
      if (left.length) set(left);
      else clear();
      finish(r.message || "");
    }
  }
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        void submit();
      }}
    >
      <fieldset
        disabled={busy}
        className="space-y-3 border-t border-white/10 pt-3 text-sm"
      >
        <div className="flex items-center justify-between">
          <strong>
            {paths
              ? managed
                ? "Feltöltés előnézete"
                : "Áthelyezés előnézete"
              : "Kijelölt fájlok"}{" "}
            · {rows.length} db
          </strong>
          <span>{size(rows.reduce((n, r) => n + r.bytes, 0))}</span>
        </div>
        {paths ? (
          <div className="max-h-80 divide-y divide-slate-700 overflow-y-auto">
            {paths.map((p) => (
              <div key={p.dest} className="break-all py-2 text-xs">
                <div className="text-slate-400">{p.source}</div>
                <div className="mt-1 text-teal-200">→ {p.dest}</div>
              </div>
            ))}
          </div>
        ) : (
          <>
            {first && series && rows.length > 1 && (
              <details className="rounded-xl bg-slate-800 p-3">
                <summary className="cursor-pointer font-semibold text-teal-200">
                  Sorozat beállítása több videóhoz
                </summary>
                <div className="mt-3 flex flex-wrap items-end gap-2">
                  <label className="grid min-w-0 flex-1 gap-1">
                    Sorozat címe
                    <input
                      className={input}
                      value={title}
                      onChange={(e) => name(e.target.value)}
                    />
                  </label>
                  <button
                    className={button}
                    type="button"
                    disabled={!title.trim()}
                    onClick={() => apply(false)}
                  >
                    Közös cím
                  </button>
                </div>
                <div className="mt-3 flex flex-wrap items-end gap-2">
                  <label className="grid gap-1">
                    Évad
                    <input
                      className={input + " w-20"}
                      type="number"
                      value={season}
                      onChange={(e) => changeSeason(e.target.value)}
                    />
                  </label>
                  <label className="grid gap-1">
                    Első rész
                    <input
                      className={input + " w-20"}
                      type="number"
                      value={start}
                      onChange={(e) => changeStart(e.target.value)}
                    />
                  </label>
                  <button
                    className={button}
                    type="button"
                    disabled={
                      !title.trim() ||
                      !season ||
                      !start ||
                      Number(season) < 0 ||
                      Number(start) < 1
                    }
                    onClick={() => apply(true)}
                  >
                    Újraszámozás a lista sorrendjében
                  </button>
                </div>
              </details>
            )}
            <div className="max-h-[45vh] divide-y divide-white/10 overflow-y-auto pr-1">
              {rows.map((row) => (
                <div key={row.key} className="space-y-2 py-3">
                  <div className="flex items-center gap-2">
                    <span className="min-w-0 flex-1 break-all">{row.file}</span>
                    <span className="shrink-0 text-xs text-slate-400">
                      {size(row.bytes)}
                    </span>
                    {rows.length > 1 && (
                      <button
                        type="button"
                        className="p-1 text-slate-300"
                        aria-label={row.file + " kihagyása"}
                        onClick={() => {
                          set(rows.filter((r) => r.key !== row.key));
                          say("");
                        }}
                      >
                        <FiX />
                      </button>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <label className="grid min-w-0 flex-1 basis-40 gap-1">
                      Cím
                      <input
                        className={input}
                        required
                        maxLength={160}
                        value={row.title}
                        onChange={(e) =>
                          patch(row.key, { title: e.target.value })
                        }
                      />
                    </label>
                    <label className="grid max-w-full gap-1">
                      Könyvtár
                      <select
                        className={input}
                        required
                        value={row.location}
                        onChange={(e) =>
                          patch(row.key, { location: e.target.value })
                        }
                      >
                        <option value="" disabled>
                          Válassz mappát
                        </option>
                        {folders
                          .filter(
                            (f) =>
                              (f.type === "music") === (row.type === "music"),
                          )
                          .map((f) => (
                            <option
                              disabled={f.unavailable}
                              key={f.location}
                              value={f.location}
                              title={f.location}
                            >
                              {f.name} · {f.location.split(/[\\/]/).pop()}
                            </option>
                          ))}
                      </select>
                    </label>
                    {folders.find((f) => f.location === row.location)?.type ===
                      "tvshows" &&
                      (["season", "episode"] as const).map((k) => (
                        <label key={k} className="grid gap-1">
                          {k === "season" ? "Évad" : "Epizód"}
                          <input
                            className={input + " w-20"}
                            required
                            min={k === "season" ? 0 : 1}
                            type="number"
                            value={Number.isFinite(row[k]) ? row[k] : ""}
                            onChange={(e) =>
                              patch(row.key, { [k]: e.target.valueAsNumber })
                            }
                          />
                        </label>
                      ))}
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
        {message && (
          <p role="alert" className="break-all text-amber-200">
            {message}
          </p>
        )}
        <div className="flex flex-wrap gap-2">
          <button className="rounded-xl bg-teal-300 px-3 py-2 font-semibold text-slate-950">
            {busy
              ? paths
                ? "Importálás…"
                : "Ellenőrzés…"
              : paths
                ? managed
                  ? "Feltöltés"
                  : "Áthelyezés"
                : "Előnézet"}
          </button>
          {paths && (
            <button
              className={button}
              type="button"
              onClick={() => preview(undefined)}
            >
              Szerkesztés
            </button>
          )}
          <button type="button" className={button} onClick={clear}>
            Mégse
          </button>
        </div>
      </fieldset>
    </form>
  );
}
