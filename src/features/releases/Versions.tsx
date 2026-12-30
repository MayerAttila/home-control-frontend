import { useState, useRef, useEffect } from "react";
import {
  FiMonitor,
  FiMessageSquare,
  FiVolume2,
  FiArrowUp,
  FiDownload,
  FiX,
  FiCheck,
  FiArrowRight,
  FiRefreshCw,
} from "react-icons/fi";
import { button, input, size } from "../media/library";
import type { Card } from "../discover/catalog";
import { api, type Target, type Release } from "./api";

import {
  audio,
  preferred,
  rank,
  badges,
  hungarianSub,
  searchTitles,
} from "./preferences";
function ReleaseBadges({ row }: { row: Release }) {
  const { resolution, languages, known } = badges(
    row.name,
    row.categoryLanguage,
  );
  const chip =
    "inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-semibold ring-1 ring-inset ";
  return (
    <span className="flex flex-wrap items-center gap-2">
      <span
        className={
          chip +
          (known
            ? "bg-sky-400/10 text-sky-200 ring-sky-300/20"
            : "bg-slate-400/10 text-slate-300 ring-white/10")
        }
      >
        <FiMonitor aria-hidden />
        {resolution}
      </span>
      <span
        className={
          chip +
          (languages.includes("Magyar")
            ? "bg-teal-400/10 text-teal-200 ring-teal-300/20"
            : "bg-slate-400/10 text-slate-300 ring-white/10")
        }
        title={
          row.categoryLanguage
            ? "nCore-kategória és kiadásnév alapján becsült hang"
            : "Kiadásnév alapján becsült hang"
        }
      >
        <FiVolume2 aria-hidden />
        {languages.join(" + ") || "Hang nem igazolt"}
      </span>
      {hungarianSub(row.name) && (
        <span
          className={
            chip + "bg-violet-400/10 text-violet-200 ring-violet-300/20"
          }
          title="A kiadás nevében jelölt felirat"
        >
          <FiMessageSquare aria-hidden />
          Magyar felirat
        </span>
      )}
      <span className="ml-auto inline-flex items-center gap-3 text-xs tabular-nums text-slate-300">
        <span className="font-semibold text-slate-100">
          {row.size == null ? "Méret ismeretlen" : size(row.size)}
        </span>
        <span className="inline-flex items-center gap-1">
          <FiArrowUp className="text-teal-300" aria-hidden />
          {row.seeders ?? "?"} seeder
        </span>
      </span>
    </span>
  );
}
export function Versions({
  card,
  originalTitle,
  season,
  episode,
  owned,
}: {
  card: Card;
  originalTitle?: string;
  season?: number;
  episode?: number;
  owned?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [busy, wait] = useState(false),
    [error, warn] = useState(""),
    [demo, preview] = useState(false),
    [verify, setVerify] = useState(false),
    [done, finish] = useState("");
  const [rows, set] = useState<Release[]>([]),
    [targets, list] = useState<Target[]>([]),
    [choice, choose] = useState(""),
    [dest, pick] = useState("");
  const lock = useRef(false);
  const target = targets.find((t) => t.id === dest),
    selected = rows.find((r) => r.id === choice);
  const tooBig =
    selected?.size != null &&
    target?.free != null &&
    selected.size > target.free;
  const title =
    card.title +
    (season == null
      ? ""
      : " · " +
        season +
        ". évad" +
        (episode ? " · " + episode + ". rész" : " · Évadcsomag"));
  async function search() {
    if (lock.current) return;
    lock.current = true;
    wait(true);
    warn("");
    finish("");
    setVerify(false);
    set([]);
    choose("");
    list([]);
    pick("");
    ref.current?.showModal();
    const [r, t] = await Promise.all([
      searchTitles(card.title, originalTitle, (title) =>
        api("search", {
          id: card.id,
          title,
          year: card.year,
          season,
          episode,
        }),
      ),
      api("targets"),
    ]);
    preview(!!r.demo);
    warn(r.error || t.error || "");
    set(
      [...(r.releases || [])].sort(
        (a, b) =>
          rank(a.name, a.categoryLanguage) - rank(b.name, b.categoryLanguage) ||
          (b.seeders ?? 0) - (a.seeders ?? 0),
      ),
    );
    const choices = (t.targets || []).filter(
      (t) => t.id === (season == null ? "movies" : "series"),
    );
    list(choices);
    if (choices.length === 1) pick(choices[0].id);
    lock.current = false;
    wait(false);
  }
  async function submit() {
    if (lock.current || !selected || !target?.mounted || tooBig) return;
    lock.current = true;
    wait(true);
    warn("");
    const r = await api("add", { releaseId: choice, targetId: dest });
    if (r.accepted && r.id) finish(r.id);
    else {
      if (r.error?.includes("Nincs visszaigazolás")) {
        choose("");
        set([]);
        await api("jobs");
        setVerify(true);
      }
      warn(r.error || "A letöltés még nincs visszaigazolva.");
    }
    lock.current = false;
    wait(false);
  }
  useEffect(
    () => () => {
      ref.current?.close();
    },
    [],
  );
  return (
    <>
      <button className={button} onClick={search} disabled={busy}>
        <FiDownload />
        {season != null && !episode ? "Évadcsomagok" : "Elérhető verziók"}
      </button>
      <dialog
        ref={ref}
        className="m-auto max-h-[88vh] w-[min(94vw,680px)] space-y-4 overflow-auto rounded-3xl border border-white/10 bg-[#151f2f] p-5 text-left text-slate-100 backdrop:bg-black/70"
      >
        <header className="flex items-start gap-3">
          <div className="min-w-0 flex-1">
            <h2 className="text-xl font-semibold">Elérhető verziók</h2>
            <p className="break-words text-sm text-slate-300">{title}</p>
          </div>
          <button
            className={button}
            aria-label="Kiadások bezárása"
            onClick={() => ref.current?.close()}
          >
            <FiX />
          </button>
        </header>
        {demo && (
          <p className="rounded-xl bg-amber-300/10 px-3 py-2 text-sm text-amber-200">
            Demó · Mintakiadások és szimulált tárhely. Nem indul valódi
            letöltés.
          </p>
        )}
        {owned && (
          <p className="text-sm text-teal-300">✓ Már szerepel a Jellyfinben.</p>
        )}
        {error && (
          <p role="alert" className="text-rose-300">
            {error}
          </p>
        )}
        {verify && (
          <button
            className={button}
            onClick={() => {
              ref.current?.close();
              window.dispatchEvent(
                new CustomEvent("open-download", { detail: "" }),
              );
            }}
          >
            Letöltések ellenőrzése
          </button>
        )}
        {done ? (
          <div className="space-y-4">
            <p className="flex items-center gap-2 text-teal-300">
              <FiCheck />
              {demo
                ? "Próba hozzáadva"
                : "A qBittorrent visszaigazolta a letöltést."}
            </p>
            <button
              className={button}
              onClick={() => {
                ref.current?.close();
                window.dispatchEvent(
                  new CustomEvent("open-download", { detail: done }),
                );
              }}
            >
              Ugrás a letöltéshez <FiArrowRight />
            </button>
          </div>
        ) : (
          <>
            {!rows.length && (
              <p className="text-sm text-slate-300">
                {busy
                  ? "Kiadások keresése…"
                  : !error
                    ? "Nincs találat ehhez a címhez."
                    : ""}
              </p>
            )}
            {!!rows.length && (
              <p
                role="status"
                className={
                  rows.some((r) => preferred(r.name, r.categoryLanguage))
                    ? "text-sm text-teal-300"
                    : "text-sm text-amber-200"
                }
              >
                {rows.some((r) => preferred(r.name, r.categoryLanguage))
                  ? "A hangot a kategória és a kiadásnév alapján jelezzük."
                  : rows.some((r) => audio(r.name, r.categoryLanguage))
                    ? "Magyar jelöléssel csak más felbontás érhető el. Válassz az alábbi kiadások közül."
                    : "Magyar hang nincs jelezve. A felirat nyelve ettől még lehet magyar."}
              </p>
            )}
            <div className="max-h-[42vh] space-y-2 overflow-auto pr-1">
              {rows.map((r) => (
                <button
                  key={r.id}
                  disabled={busy}
                  aria-pressed={choice === r.id}
                  className="w-full rounded-xl border border-white/10 bg-slate-950/30 p-3 text-left hover:border-teal-300/40 aria-pressed:border-teal-300 aria-pressed:bg-teal-300/10"
                  onClick={() => choose(r.id)}
                >
                  <ReleaseBadges row={r} />
                  <span className="mt-2 block break-all text-xs leading-5 text-slate-300">
                    {r.name}
                  </span>
                  {r.running && (
                    <span className="text-xs text-teal-300">Már felvéve</span>
                  )}
                </button>
              ))}
            </div>
            {!!rows.length && (
              <>
                <label className="block text-sm">
                  Célmeghajtó
                  <select
                    className={input + " mt-1 w-full"}
                    value={dest}
                    onChange={(e) => pick(e.target.value)}
                    disabled={busy}
                  >
                    <option value="">Válassz célt</option>
                    {targets.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.label} ·{" "}
                        {t.mounted && t.free != null
                          ? size(t.free) + " szabad"
                          : "Nincs csatolva"}
                      </option>
                    ))}
                  </select>
                </label>
                {tooBig && (
                  <p role="alert" className="text-rose-300">
                    Kevés a szabad hely.
                  </p>
                )}
                <p className="text-xs text-slate-400">
                  A feliratot csak akkor jelezzük, ha a kiadás neve külön utal
                  rá.
                </p>
              </>
            )}
            {selected &&
              !preferred(selected.name, selected.categoryLanguage) && (
                <p role="alert" className="text-sm text-amber-200">
                  {!audio(selected.name, selected.categoryLanguage)
                    ? "A kiválasztott kiadás magyar hangsávja nem igazolt."
                    : "A kiválasztott kiadás eltér a 720p / 1080p beállítástól."}
                </p>
              )}
            <footer className="flex flex-wrap justify-between gap-2">
              <button className={button} disabled={busy} onClick={search}>
                <FiRefreshCw />
                Új keresés
              </button>
              {!!rows.length && (
                <button
                  className={button + " !bg-teal-300 !text-slate-950"}
                  disabled={busy || !selected || !target?.mounted || tooBig}
                  onClick={submit}
                >
                  {busy
                    ? "Visszaigazolás…"
                    : demo
                      ? "Próbaletöltés"
                      : selected?.running
                        ? "Meglévő letöltés ellenőrzése"
                        : "Letöltés a Jetsonra"}
                </button>
              )}
            </footer>
          </>
        )}
      </dialog>
    </>
  );
}
