import { bridges } from "../../platform";
import { useEffect, useState } from "react";
import { FiAlertCircle, FiCheckCircle, FiUpload, FiX } from "react-icons/fi";
import { request, type ImportState } from "./library";
export function ImportStatus() {
  const [state, set] = useState<ImportState | null>(null);
  useEffect(() => {
    let current = true;
    const unsubscribe = bridges.library.onProgress((next) => {
      current = false;
      set(next);
    });
    void request("importProgress").then((reply) => {
      if (current) set(reply.status ?? null);
    });
    return () => {
      current = false;
      unsubscribe();
    };
  }, []);
  if (!state) return null;
  const { title, completed, total, file, running, warning, message } = state;
  const Icon = running ? FiUpload : warning ? FiAlertCircle : FiCheckCircle;
  return (
    <section
      id="import-status"
      role="status"
      className="sticky top-2 z-20 mb-4 rounded-2xl border border-white/10 bg-[#162435] px-4 py-3 text-sm shadow-lg"
    >
      <div className="flex items-center gap-3">
        <Icon
          className={
            warning
              ? "size-5 shrink-0 text-amber-300"
              : "size-5 shrink-0 text-teal-300"
          }
        />
        <strong>{title}</strong>
        <span className="ml-auto shrink-0 tabular-nums">
          {completed} / {total} fájl
        </span>
        {!running && (
          <button
            aria-label="Importértesítés bezárása"
            className="rounded-lg p-1 hover:bg-white/10"
            onClick={() =>
              request("dismissImport", { revision: state.revision })
            }
          >
            <FiX />
          </button>
        )}
      </div>
      {running ? (
        <>
          <div
            className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-700"
            role="progressbar"
            aria-label="Elkészült fájlok"
            aria-valuenow={completed}
            aria-valuemax={total}
          >
            <div
              className="h-full bg-teal-300 transition-all"
              style={{ width: (100 * completed) / total + "%" }}
            />
          </div>
          {file && (
            <p title={file} className="mt-2 truncate text-xs text-slate-300">
              {file}
            </p>
          )}
        </>
      ) : (
        warning && (
          <p className="mt-1 max-h-24 overflow-auto break-all text-xs text-amber-100">
            {message}
          </p>
        )
      )}
    </section>
  );
}
