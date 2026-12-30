import { platform } from "../../platform";
import {
  createContext,
  useContext,
  useEffect,
  useState,
  useRef,
  type ReactNode,
} from "react";
import { FiBell, FiX } from "react-icons/fi";
import { storageKey, type Card } from "../discover/catalog";
import { request } from "../media/library";

export function dayKey(date = new Date()) {
  return date.toLocaleDateString("sv-SE");
}
export function monthAt(key: string, offset = 0) {
  const [y, m] = key.split("-").map(Number);
  return dayKey(new Date(y, m - 1 + offset, 1, 12)).slice(0, 7);
}
type Air = { date: string; season: number; episode: number; title: string };
export type Release = {
  key: string;
  date: string;
  card: Card;
  air?: Air;
  local?: boolean;
};
type Alert = {
  key: string;
  kind: "enabled" | "available";
  day: string;
  title: string;
};
export type Notice = Omit<Alert, "kind"> & {
  kind: Alert["kind"] | "downloads" | "service" | "storage";
  read?: boolean;
  at?: number;
};
type State = {
  system?: boolean;
  downloads?: boolean;
  inbox?: Notice[];
  accent?: string;
  avatar?: string;
  owner: string;
  today: string;
  cards: Card[];
  events: Release[];
  alerts: Alert[];
  fresh: string[];
  enabled: boolean;
  available: boolean;
  loading: boolean;
  note: string;
  migrated?: boolean;
  error?: string;
};
const empty: State = {
  owner: "",
  today: dayKey(),
  cards: [],
  events: [],
  alerts: [],
  fresh: [],
  enabled: false,
  available: false,
  loading: true,
  note: "",
};
type Model = State & {
  openSaved: () => void;
  month: string;
  move: (month: string) => void;
  count: number;
  refresh: () => void;
  appearance: (key: "accent" | "avatar", value: string) => Promise<string>;
  notify: (p: object) => Promise<string>;
  toggle: () => void;
  toggleAvailable: () => void;
  save: (card: Card, add: boolean) => Promise<string>;
  dismiss: (kind: Alert["kind"]) => void;
};
const Context = createContext<Model | null>(null);
export function useReleases() {
  return useContext(Context)!;
}
const pref = "hc.release-notifications";
async function migrate(owner: string, call: (p: object) => Promise<State>) {
  const pin = "hc.personal.owner",
    done = "hc.personal.migrated";
  if (localStorage.getItem(done)) return;
  const day = dayKey(),
    sentKey = "hc.notified." + day;
  if (
    ![storageKey, pref, "hc.wishlist.seen", sentKey].some(
      (k) => localStorage.getItem(k) !== null,
    )
  )
    return;
  if (!localStorage.getItem(pin)) localStorage.setItem(pin, owner);
  if (localStorage.getItem(pin) !== owner) return;
  const list = (k: string) => {
    const a = JSON.parse(localStorage.getItem(k) || "[]");
    if (!Array.isArray(a)) throw Error();
    return a;
  };
  const cards: Card[] = list(storageKey);
  const result = await call({
    op: "migrate",
    cards,
    enabled: localStorage.getItem(pref) !== "off",
    day,
    sent: list(sentKey),
    seen: list("hc.wishlist.seen"),
  });
  if (!result.migrated) throw Error();
  const check = await call({ op: "get" });
  if (
    check.owner !== owner ||
    !check.migrated ||
    !cards.every((c) => check.cards.some((x) => x.id === c.id))
  )
    throw Error();
  localStorage.setItem(done, owner);
}
export function Releases({
  children,
  open,
}: {
  children: ReactNode;
  open: () => void;
}) {
  const [state, set] = useState(empty),
    [month, move] = useState(() => monthAt(dayKey()));
  const submit = useRef<(p: object) => Promise<string>>(
    async () => "Csatlakoztasd a Jellyfin-profilodat.",
  );
  useEffect(() => {
    let alive = true,
      owner = "",
      timer = 0,
      afterImport = 0,
      queue = Promise.resolve("");
    const call = (p: object) =>
      request("personal", { owner, month, ...p }) as Promise<State>;
    function apply(r: State) {
      if (!alive || r.owner !== owner || !r.cards) return;
      set(r);
      for (const kind of ["enabled", "available"] as const) {
        const fresh = r.alerts.filter(
          (a) => a.kind === kind && r.fresh.includes(a.key),
        );
        if (!fresh.length) continue;
        if (kind === "available")
          window.dispatchEvent(new Event("wishlist-ready"));
        void request(kind === "enabled" ? "releaseNotify" : "wishlistNotify", {
          owner,
          title: fresh
            .map((a) => a.title)
            .join(", ")
            .slice(0, 200),
        });
      }
    }
    async function sync(p: object) {
      if (!alive) return "";
      clearTimeout(timer);
      let delay = 30000;
      try {
        if (!owner) {
          const profile = await request("profile");
          if (!alive) return "";
          if (!profile.active)
            throw Error(
              profile.error || "Csatlakoztasd a Jellyfin-profilodat.",
            );
          owner = profile.active;
          try {
            if (platform.capabilities.desktop)
              await migrate(owner, async (input) => {
                const r = await call(input);
                apply(r);
                return r;
              });
          } catch {
            owner = "";
            throw Error(
              "A régi lista átvétele nem sikerült. Az eredeti mentés megmaradt.",
            );
          }
        }
        if (!alive) return "";
        const r = await call(p);
        if (r.error || !r.cards || r.owner !== owner)
          throw Error(r.error || "A lista nem érhető el.");
        apply(r);
        if (r.loading) delay = 650;
        if (month === monthAt(state.today) && month !== monthAt(r.today))
          move(monthAt(r.today));
        return "";
      } catch (e) {
        const note = e instanceof Error ? e.message : "A lista nem érhető el.";
        if (alive) set((s) => ({ ...s, loading: false, note }));
        return note;
      } finally {
        if (alive) timer = window.setTimeout(() => send({ op: "get" }), delay);
      }
    }
    function send(p: object) {
      return (queue = queue.then(() => sync(p)));
    }
    submit.current = send;
    void send({ op: "get" });
    const refresh = () => void send({ op: "refresh" });
    const off = platform.onProgress((s) => {
      if (s && !s.running && s.completed) {
        clearTimeout(afterImport);
        afterImport = window.setTimeout(refresh, 15000);
      }
    });
    window.addEventListener("tmdb-change", refresh);
    return () => {
      alive = false;
      off();
      clearTimeout(afterImport);
      clearTimeout(timer);
      window.removeEventListener("tmdb-change", refresh);
    };
  }, [month, state.today]);
  useEffect(() => {
    document.documentElement.dataset.accent = state.accent || "teal";
    return () => {
      delete document.documentElement.dataset.accent;
    };
  }, [state.accent]);
  const { today, enabled, available, alerts } = state;
  function dismiss(kind: Alert["kind"]) {
    void submit.current({
      op: "read",
      keys: alerts.filter((a) => a.kind === kind).map((a) => a.key),
    });
  }
  const notice = alerts
    .filter((a) => a.kind === "enabled")
    .map((a) => a.title)
    .join(", ");
  return (
    <Context.Provider
      value={{
        ...state,
        openSaved: open,
        month,
        move,
        count: state.cards.length,
        dismiss,
        appearance: (key, value) =>
          submit.current({ op: "appearance", key, value }),
        notify: (p) => submit.current(p),
        toggle: () =>
          void submit.current({
            op: "settings",
            key: "enabled",
            value: !enabled,
          }),
        toggleAvailable: () =>
          void submit.current({
            op: "settings",
            key: "available",
            value: !available,
          }),
        refresh: () => void submit.current({ op: "refresh" }),
        save: (card, add) => submit.current({ op: "save", card, add }),
      }}
    >
      {notice && (
        <div className="mb-4 flex items-center gap-3 rounded-xl bg-teal-300/10 p-4 text-sm text-teal-200">
          <FiBell />
          <button
            className="min-w-0 flex-1 truncate text-left"
            onClick={() => {
              move(monthAt(today));
              open();
              dismiss("enabled");
            }}
          >
            {alerts.some((a) => a.kind === "enabled" && a.day !== today)
              ? "Premierek"
              : "Mai premierek"}{" "}
            · {notice}
          </button>
          <button
            aria-label="Premierértesítés bezárása"
            onClick={() => dismiss("enabled")}
          >
            <FiX />
          </button>
        </div>
      )}
      {children}
    </Context.Provider>
  );
}
