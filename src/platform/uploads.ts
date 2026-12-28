import type { ImportState, Choice, Reply } from "../features/media/library";
import { failure, jelly } from "../api/http";
type Row = Choice & { location: string };
type Listener = (s: ImportState | null) => void;
const listeners = new Set<Listener>();
let status: ImportState | null = null,
  revision = 0,
  owner = "";
const files = new Map<string, File>();
function publish(next: Omit<ImportState, "revision"> | null) {
  status = next && { ...next, revision: ++revision };
  listeners.forEach((fn) => fn(status));
}
async function call<T>(user: string, op: string, input: object = {}) {
  const r = await jelly<T & { error?: string }>("libraryUpload", {
    owner: user,
    op,
    ...input,
  });
  if (r.error) throw Error(r.error);
  return r;
}
async function profile() {
  const r = await jelly<Reply>("profile");
  if (!r.active) throw Error("Válassz Jellyfin-profilt.");
  return r.active;
}
function pick() {
  return new Promise<File[]>((resolve) => {
    const input = document.createElement("input");
    input.type = "file";
    input.multiple = true;
    input.accept = "video/*,audio/*,.mkv,.avi,.m4v,.m2ts,.ts,.flac,.opus";
    input.onchange = () => resolve(Array.from(input.files || []));
    input.oncancel = () => resolve([]);
    input.click();
  });
}
async function upload(
  user: string,
  row: Row,
  dest: string,
  progress: (percent: number) => void,
) {
  const file = files.get(row.key);
  if (!file || file.size !== row.bytes || file.name !== row.file)
    throw Error("Válaszd ki újra a fájlokat.");
  const { sha256 } = await import("@noble/hashes/sha2.js");
  const hash = sha256.create();
  const { id } = await call<{ id: string }>(user, "begin", { row, dest });
  try {
    let offset = 0;
    while (offset < file.size) {
      const chunk = new Uint8Array(
        await file.slice(offset, offset + 524288).arrayBuffer(),
      );
      hash.update(chunk);
      let raw = "";
      for (let i = 0; i < chunk.length; i += 8192)
        raw += String.fromCharCode(...chunk.subarray(i, i + 8192));
      const r = await call<{ offset: number }>(user, "chunk", {
        id,
        offset,
        data: btoa(raw),
      });
      offset += chunk.length;
      if (r.offset !== offset) throw Error("Hibás fájlpozíció.");
      progress(Math.floor((100 * offset) / file.size));
    }
    const digest = Array.from(hash.digest(), (b) =>
      b.toString(16).padStart(2, "0"),
    ).join("");
    const result = await call<{ ok: boolean; refreshed: boolean }>(
      user,
      "finish",
      { id, digest },
    );
    if (!result.ok) throw Error("Ellenőrizd a szerveren az import állapotát.");
    return result.refreshed;
  } catch (e) {
    void call(user, "abort", { id }).catch(() => {});
    throw e;
  }
}
export const uploads = {
  subscribe(fn: Listener) {
    listeners.add(fn);
    return () => {
      listeners.delete(fn);
    };
  },
  async request(action: string, input: object): Promise<Reply> {
    const p = input as {
      rows: Row[];
      paths?: Reply["paths"];
      revision?: number;
    };
    if (action === "importProgress") return { status };
    if (action === "dismissImport") {
      if (status && !status.running && status.revision === p.revision)
        publish(null);
      return {};
    }
    if (action === "storage")
      return {
        ...(await call<Reply>(await profile(), "storage")),
        managed: true,
      };
    if (status?.running) throw Error("Import folyamatban.");
    if (action === "pickFolder") throw Error("Válassz fájlokat.");
    if (action === "pick") {
      const selected = await pick();
      if (!selected.length) return {};
      const user = await profile();
      const rows = selected.map((file) => ({
        key: crypto.randomUUID(),
        file: file.name,
        bytes: file.size,
      }));
      const { choices } = await call<{ choices: Choice[] }>(user, "suggest", {
        rows,
      });
      files.clear();
      owner = user;
      rows.forEach((r, i) => files.set(r.key, selected[i]));
      return { choices };
    }
    const user = owner;
    const { paths } = await call<{ paths: string[] }>(user, "preview", {
      rows: p.rows,
    });
    if (action === "preview")
      return {
        paths: paths.map((dest, i) => ({ dest, source: p.rows[i].file })),
      };
    if (
      !p.paths ||
      p.paths.length !== paths.length ||
      paths.some((x, i) => x !== p.paths?.[i].dest)
    )
      throw Error("A cél megváltozott.");
    if (!confirm(paths.length + " fájl feltöltése? Az eredetik megmaradnak."))
      return {};
    const finished: string[] = [],
      total = paths.length;
    let issue = "",
      refresh = true;
    try {
      for (const [i, row] of p.rows.entries()) {
        const show = (n: number) =>
          publish({
            running: true,
            title: "Importálás",
            completed: i,
            total,
            file: row.file + " · " + n + "%",
          });
        show(0);
        if (!(await upload(user, row, paths[i], show))) refresh = false;
        files.delete(row.key);
        finished.push(row.key);
      }
    } catch (e) {
      issue = failure(e).error;
    }
    const message =
      finished.length +
      " / " +
      total +
      " fájl feltöltve. " +
      issue +
      (refresh ? "" : " A Jellyfin frissítése nem sikerült.");
    publish({
      running: false,
      title: issue ? "Az import megszakadt" : "Importálás kész",
      completed: finished.length,
      total,
      message,
      warning: !!issue || !refresh,
    });
    return { finished, message };
  },
};
