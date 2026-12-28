import { useEffect, useRef, useState } from "react";
import {
  FiBell,
  FiBellOff,
  FiChevronLeft,
  FiChevronRight,
  FiRefreshCw,
  FiX,
  FiCalendar,
} from "react-icons/fi";
import { useReleases, monthAt, dayKey, type Release } from "./Releases";
import { Artwork } from "../discover/Artwork";
import { Details } from "../discover/Details";
import { button, request } from "../media/library";
import type { Card } from "../discover/catalog";

function Detail({ event, close }: { event: Release; close: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [card, select] = useState<Card>(event.card),
    [links, set] = useState<Record<string, string>>();
  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    let active = true;
    request("discoverIds").then(
      (r: { links?: Record<string, string>; error?: string }) => {
        if (active) set(r.links);
      },
    );
    return () => {
      active = false;
      dialog.close();
    };
  }, []);
  return (
    <dialog
      ref={ref}
      onCancel={close}
      className="m-auto max-h-[88vh] w-[min(94vw,800px)] overflow-auto rounded-3xl border border-white/10 bg-[#151f2f] p-5 text-slate-100 backdrop:bg-black/70"
    >
      <header className="mb-4 flex items-center justify-between gap-3">
        <h2 className="text-xl font-semibold">{card.title}</h2>
        <button
          aria-label="Adatlap bezárása"
          className={button}
          onClick={close}
        >
          <FiX />
        </button>
      </header>
      <Details
        key={card.id}
        card={card}
        links={links}
        select={(c) => {
          select(c);
          ref.current?.scrollTo(0, 0);
        }}
        initialSeason={
          event.card.id === card.id ? event.air?.season : undefined
        }
      />
    </dialog>
  );
}
function label(e: Release) {
  return e.air
    ? "S" +
        e.air.season +
        " E" +
        e.air.episode +
        " · " +
        (e.air.title || "Epizód")
    : e.local
      ? "Magyar mozibemutató"
      : "Eredeti premier";
}
const icon = "rounded-xl p-2.5 text-slate-300 hover:bg-slate-700";
export function Calendar({ discover }: { discover: () => void }) {
  const {
    today,
    events,
    month,
    move,
    enabled,
    toggle,
    available,
    toggleAvailable,
    owner,
    loading,
    note,
    refresh,
    count,
  } = useReleases();
  const [filter, choose] = useState(0),
    [picked, pick] = useState(""),
    [detail, show] = useState<Release>();
  const first = new Date(month + "-01T12:00:00"),
    offset = (first.getDay() + 6) % 7;
  const days = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
  const cells = Array.from(
    { length: Math.ceil((offset + days) / 7) * 7 },
    (_, i) =>
      dayKey(
        new Date(first.getFullYear(), first.getMonth(), 1 + i - offset, 12),
      ),
  );
  const matches = events.filter((e) => !filter || (filter === 2) === !!e.air);
  const visible = matches.filter((e) => e.date.startsWith(month));
  const selected = picked.startsWith(month) ? picked : "";
  const rows = selected ? visible.filter((e) => e.date === selected) : visible;
  function go(m: string, d = "") {
    move(m);
    pick(d);
  }
  const format = (d: string) =>
    new Date(d + "T12:00:00").toLocaleDateString("hu-HU", {
      month: "long",
      day: "numeric",
      weekday: "long",
    });
  return (
    <section className="space-y-5">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">Megjelenési naptár</h1>
        <div className="flex flex-wrap items-center gap-2">
          <button
            className={icon}
            title="Frissítés"
            aria-label="Naptár frissítése"
            disabled={loading}
            onClick={refresh}
          >
            <FiRefreshCw className={loading ? "animate-spin" : ""} />
          </button>
          <button
            className={button}
            disabled={!owner}
            aria-pressed={available}
            onClick={toggleAvailable}
          >
            {available ? <FiBell /> : <FiBellOff />}Jellyfin-értesítések{" "}
            {available ? "be" : "ki"}
          </button>
          <button
            className={button}
            disabled={!owner}
            aria-pressed={enabled}
            onClick={toggle}
          >
            {enabled ? <FiBell /> : <FiBellOff />}Premierértesítések{" "}
            {enabled ? "be" : "ki"}
          </button>
        </div>
      </header>
      <div className="flex flex-wrap items-center gap-2">
        {["Összes", "Filmek", "Sorozatok"].map((t, i) => (
          <button
            className={button}
            key={i}
            aria-pressed={filter === i}
            onClick={() => {
              choose(i);
              pick("");
            }}
          >
            {t}
          </button>
        ))}
        <button className="ml-auto text-sm text-teal-300" onClick={discover}>
          Felfedezés ↗
        </button>
      </div>
      {note && (
        <p role="status" className="text-sm text-amber-200">
          {note}
        </p>
      )}
      <div className="rounded-2xl border border-white/10 bg-[#151f2f] p-3 sm:p-5">
        <header className="mb-4 flex flex-wrap items-center gap-1">
          <h2 className="mr-auto text-lg font-semibold">
            {first.toLocaleDateString("hu-HU", {
              year: "numeric",
              month: "long",
            })}
          </h2>
          <button
            className={button}
            onClick={() => {
              choose(0);
              go(monthAt(today), today);
            }}
          >
            Ma
          </button>
          <button
            className={icon}
            aria-label="Előző hónap"
            onClick={() => go(monthAt(month, -1))}
          >
            <FiChevronLeft />
          </button>
          <button
            className={icon}
            aria-label="Következő hónap"
            onClick={() => go(monthAt(month, 1))}
          >
            <FiChevronRight />
          </button>
        </header>
        <div className="grid grid-cols-7 gap-1 text-center text-xs">
          {["H", "K", "Sze", "Cs", "P", "Szo", "V"].map((d) => (
            <span className="pb-2 text-slate-400" key={d}>
              {d}
            </span>
          ))}
          {cells.map((d) => {
            const items = matches.filter((e) => e.date === d);
            const inMonth = d.startsWith(month);
            return (
              <button
                key={d}
                aria-current={d === today ? "date" : undefined}
                aria-pressed={d === selected}
                aria-label={format(d) + ", " + items.length + " megjelenés"}
                title={items
                  .map((e) => e.card.title + " · " + label(e))
                  .join("\n")}
                onClick={() => go(d.slice(0, 7), selected === d ? "" : d)}
                className={
                  "flex min-h-12 min-w-0 flex-col items-center gap-1 rounded-lg border p-1 hover:bg-slate-700 aria-pressed:border-teal-300 aria-pressed:bg-teal-300/10 sm:min-h-20 sm:items-start sm:p-2 " +
                  (inMonth ? "bg-slate-950/30" : "opacity-40 ") +
                  " " +
                  (today === d ? "border-teal-300/50" : "border-transparent")
                }
              >
                <span
                  className={
                    "grid size-5 place-items-center rounded-full " +
                    (today === d ? "bg-teal-300 font-bold text-slate-950" : "")
                  }
                >
                  {Number(d.slice(-2))}
                </span>
                {items.length > 0 && (
                  <div className="flex max-w-full items-center gap-1">
                    {items.slice(0, 2).map((e) => (
                      <span
                        key={e.key}
                        className={
                          "size-1.5 shrink-0 rounded-full " +
                          (e.air ? "bg-sky-300" : "bg-teal-300")
                        }
                      />
                    ))}
                    {items.length > 2 && (
                      <span className="text-[9px]">+{items.length - 2}</span>
                    )}
                  </div>
                )}
                {items.length > 0 && (
                  <span className="hidden max-w-full truncate text-left text-[11px] sm:block">
                    {items[0].card.title}
                  </span>
                )}
              </button>
            );
          })}
        </div>
        <div className="mt-4 flex gap-4 text-xs text-slate-400">
          <span>
            <span className="text-teal-300">●</span> Film
          </span>
          <span>
            <span className="text-sky-300">●</span> Epizód
          </span>
          <span className="ml-auto">TMDB · {visible.length} megjelenés</span>
        </div>
      </div>
      <header className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-semibold">
          {selected ? format(selected) : "A hónap megjelenései"}
        </h2>
        {selected && (
          <button className="text-sm text-teal-300" onClick={() => pick("")}>
            Teljes hónap
          </button>
        )}
      </header>
      {loading && (
        <p role="status" className="text-sm text-slate-400">
          Dátumok frissítése…
        </p>
      )}
      {!loading && !rows.length && (
        <div className="rounded-2xl bg-slate-800/50 p-5 text-center text-sm text-slate-300">
          <FiCalendar className="mx-auto mb-2 size-6 text-teal-300" />
          {!count
            ? "Ments filmeket és sorozatokat a Felfedezés oldalon, hogy itt lásd a premierjeiket."
            : selected
              ? "Erre a napra nincs bejelentett premier."
              : "Ebben a hónapban nincs ismert premier a listádról."}
        </div>
      )}
      <div className="grid gap-2 lg:grid-cols-2">
        {rows.map((e) => (
          <button
            key={e.key}
            className="flex min-w-0 items-center gap-3 rounded-2xl border border-white/10 bg-[#151f2f] p-3 text-left hover:border-teal-300/50"
            onClick={() => show(e)}
          >
            <div className="relative h-16 w-11 shrink-0 overflow-hidden rounded-lg">
              <Artwork card={e.card} />
            </div>
            <div className="min-w-0 flex-1">
              <p
                className={
                  e.air ? "text-xs text-sky-300" : "text-xs text-teal-300"
                }
              >
                {e.date === today ? "Ma" : format(e.date)}
              </p>
              <p className="truncate font-semibold">{e.card.title}</p>
              <p className="truncate text-sm text-slate-400">{label(e)}</p>
            </div>
            <FiChevronRight />
          </button>
        ))}
      </div>
      {detail && <Detail event={detail} close={() => show(undefined)} />}
    </section>
  );
}
