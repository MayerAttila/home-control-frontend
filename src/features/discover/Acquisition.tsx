import { useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  FiCheck,
  FiClock,
  FiDownload,
  FiZap,
  FiRefreshCw,
} from "react-icons/fi";
import { button, request } from "../media/library";
import type { Card } from "./catalog";

const labels = {
  new: "Automatikus beszerzés",
  available: "Már a médiatárban",
  requested: "Igény elküldve",
  pending: "Jóváhagyásra vár",
  manual: "Kézzel hozzáadva",
  partial: "Részben elérhető",
};
type State = keyof typeof labels;
export function Acquisition({
  card,
  season,
  owned,
}: {
  card: Card;
  season?: number;
  owned: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const lock = useRef(false);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");
  const [sent, setSent] = useState<State>();
  const data = { id: card.id, season };
  const status = useQuery({
    queryKey: ["acquisition", card.id, season ?? null],
    enabled: !owned,
    retry: false,
    queryFn: async () => {
      const r = await request("acquisitionStatus", data);
      if (r.error) throw Error(r.error);
      return r.acquisition ?? null;
    },
  });
  const state = owned ? "available" : (sent ?? status.data);
  if (!owned && status.data === null) return null;
  const blocked = !!state && state !== "new";
  const title =
    card.title +
    (season == null
      ? card.year
        ? " (" + card.year + ")"
        : ""
      : " · " + season + ". évad");
  const Icon =
    state === "available"
      ? FiCheck
      : state === "manual"
        ? FiDownload
        : blocked
          ? FiClock
          : FiZap;
  async function send() {
    if (
      lock.current ||
      state !== "new" ||
      status.isFetching ||
      status.error ||
      problem
    )
      return;
    lock.current = true;
    setBusy(true);
    try {
      const r = await request("acquisitionRequest", {
        ...data,
        confirmed: true,
      });
      if (r.error || !r.acquisition || r.acquisition === "new")
        setProblem(r.error || "Nincs visszaigazolás. Ellenőrizd az állapotot.");
      else setSent(r.acquisition);
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  return (
    <>
      <button
        className={
          button +
          (blocked
            ? " !bg-teal-300/10 !text-teal-200"
            : " !bg-teal-300 !text-slate-950 hover:!bg-teal-200")
        }
        onClick={() => ref.current?.showModal()}
        disabled={owned || busy}
      >
        <Icon />
        {state ? labels[state] : "Automatikus beszerzés"}
      </button>
      <dialog
        ref={ref}
        aria-label="Automatikus beszerzés"
        onCancel={(e) => {
          if (busy) e.preventDefault();
        }}
        className="m-auto w-[min(94vw,440px)] space-y-4 rounded-3xl border border-white/10 bg-[#151f2f] p-6 text-left text-slate-100 backdrop:bg-black/70"
      >
        <div>
          <p className="mb-2 flex items-center gap-2 text-sm text-teal-300">
            <Icon />
            {state ? labels[state] : "Automatikus beszerzés"}
          </p>
          <h2 className="text-xl font-semibold">{title}</h2>
        </div>
        <div role="status" className="text-sm leading-6 text-slate-300">
          {busy
            ? "Igény küldése…"
            : status.isFetching
              ? "Állapot ellenőrzése…"
              : problem ||
                status.error?.message ||
                (state === "new" ? (
                  <>
                    <p className="mb-2 font-semibold text-slate-100">
                      Magyar hang · 1080p vagy 720p
                    </p>
                    {season == null ? "A film" : "A teljes kiválasztott évad"}{" "}
                    beszerzését kéred. Ha van megfelelő kiadás, a letöltés
                    automatikusan elindulhat. Ha nincs, az igény függőben marad.
                  </>
                ) : state === "pending" ? (
                  "A Seerrben jóváhagyásra vár az igény."
                ) : state === "manual" ? (
                  "Ez a kiadás már a qBittorrent listáján van. A Letöltések oldalon követheted."
                ) : state === "partial" ? (
                  "Az évad egy része már megvan. A hiányzó részeket egyenként választhatod ki."
                ) : state === "available" ? (
                  "Ez a tartalom már elérhető a Jellyfinben."
                ) : (
                  "A Seerr fogadta az igényt. A letöltés akkor jelenik meg a Letöltések oldalon, ha van megfelelő kiadás."
                ))}
        </div>
        <div className="flex flex-wrap justify-end gap-2">
          <button
            className={button}
            disabled={busy}
            aria-label={blocked ? "Igény bezárása" : "Mégse"}
            onClick={() => ref.current?.close()}
          >
            {!blocked ? "Mégse" : "Bezárás"}
          </button>
          {problem || status.error || blocked ? (
            <button
              className={button}
              disabled={status.isFetching || busy}
              onClick={() => {
                setProblem("");
                setSent(undefined);
                void status.refetch();
              }}
            >
              <FiRefreshCw />
              Frissítés
            </button>
          ) : (
            <button
              className={button + " !bg-teal-300 !text-slate-950"}
              disabled={busy || status.isFetching || state !== "new"}
              onClick={send}
            >
              Igény küldése
            </button>
          )}
        </div>
      </dialog>
    </>
  );
}
