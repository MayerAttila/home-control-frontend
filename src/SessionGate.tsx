import {
  useEffect,
  useRef,
  useState,
  createContext,
  useContext,
  type ReactNode,
} from "react";
import {
  FiHome,
  FiSmartphone,
  FiLogOut,
  FiX,
  FiMonitor,
  FiShield,
} from "react-icons/fi";
import { api } from "./api/generated";
import { setCsrf, failure } from "./api/http";
import { button, input } from "./features/media/library";
import { preview, capabilities } from "./platform";
type Session = Awaited<ReturnType<typeof api.current>>;
const Context = createContext<{
  session: Session;
  refresh: () => Promise<void>;
} | null>(null);
export function SessionButton() {
  const context = useContext(Context);
  const dialog = useRef<HTMLDialogElement>(null);
  const [error, warn] = useState(""),
    [busy, set] = useState(false);
  if (!context) return null;
  const { session, refresh } = context;
  async function revoke(id: string) {
    if (busy) return;
    set(true);
    warn("");
    try {
      await api.revoke({ id });
      if (id === session.id) {
        location.reload();
        return;
      }
      await refresh();
    } catch (e) {
      warn(failure(e).error);
    } finally {
      set(false);
    }
  }
  return (
    <>
      <button
        className="ml-auto flex size-11 shrink-0 items-center justify-center rounded-full bg-teal-300/10 text-teal-200 md:ml-0 md:w-full md:justify-start md:gap-4 md:overflow-hidden md:rounded-xl md:px-3.5 md:text-sm"
        aria-label="Munkamenetek"
        onClick={() => {
          dialog.current?.showModal();
          void refresh().catch((e) => warn(failure(e).error));
        }}
      >
        <FiShield className="size-5 shrink-0" />
        <span className="rail-label hidden md:inline">Munkamenetek</span>
      </button>
      <dialog
        ref={dialog}
        className="m-auto w-[min(94vw,28rem)] rounded-3xl border border-white/10 bg-[#151f2f] p-5 text-slate-100 backdrop:bg-black/70"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-semibold">Bejelentkezett eszközök</h2>
          <button
            aria-label="Bezárás"
            className="grid size-11 place-items-center"
            onClick={() => dialog.current?.close()}
          >
            <FiX />
          </button>
        </div>
        {session.devices.map((d) => (
          <div
            key={d.id}
            className="flex items-center gap-3 border-b border-slate-700 py-4 text-sm"
          >
            {d.id === session.id ? (
              <FiSmartphone className="size-5 shrink-0 text-teal-300" />
            ) : (
              <FiMonitor className="size-5 shrink-0" />
            )}
            <div className="min-w-0 flex-1">
              <p className="break-words">
                {d.name}
                {d.id === session.id ? " · Ez az eszköz" : ""}
              </p>
              <p className="text-xs font-normal text-slate-400">
                Lejár {new Date(d.expires * 1000).toLocaleDateString("hu-HU")}
              </p>
            </div>
            {d.id !== session.id && (
              <button
                className={button}
                disabled={busy}
                onClick={() => void revoke(d.id)}
              >
                Visszavonás
              </button>
            )}
          </div>
        ))}
        {error && <p role="alert">{error}</p>}
        <button
          disabled={busy}
          onClick={() => void revoke(session.id)}
          className={button + " mt-5 w-full min-h-11"}
        >
          <FiLogOut />
          Kijelentkezés
        </button>
      </dialog>
    </>
  );
}
function Login({
  refresh,
  error,
}: {
  refresh: () => Promise<void>;
  error: string;
}) {
  const [busy, set] = useState(false),
    [note, warn] = useState("");
  return (
    <main className="grid min-h-dvh place-items-center bg-[radial-gradient(ellipse_at_top,#10343a,transparent_60%)] px-5">
      <form
        className="w-full max-w-sm rounded-3xl border border-white/10 bg-[#151f2f] p-6 shadow-2xl"
        onSubmit={async (e) => {
          e.preventDefault();
          if (busy) return;
          const data = new FormData(e.currentTarget);
          set(true);
          warn("");
          try {
            await api.login({
              code: String(data.get("code")),
              name: String(data.get("name")),
            });
            await refresh();
          } catch (err) {
            warn(failure(err).error);
          } finally {
            set(false);
          }
        }}
      >
        <FiHome className="mb-6 size-14 rounded-2xl bg-teal-300 p-3 text-slate-950" />
        <h1 className="text-2xl font-semibold">Home Control</h1>
        <p className="my-3 text-sm text-slate-300">
          A belépéshez add meg a szerveren létrehozott egyszer használatos
          kódot.
        </p>
        <label className="mt-5 block text-sm">
          Eszköz neve
          <input
            name="name"
            className={input + " mt-2 w-full text-base"}
            maxLength={60}
            defaultValue={
              matchMedia("(pointer: coarse)").matches
                ? "Telefonom"
                : "Böngészőm"
            }
            required
          />
        </label>
        <label className="mt-4 block text-sm">
          Párosítókód
          <input
            name="code"
            autoComplete="one-time-code"
            autoCapitalize="characters"
            spellCheck={false}
            required
            maxLength={32}
            placeholder="XXXX-XXXX-XXXX-XXXX"
            className={
              input +
              " mt-2 w-full font-mono text-base uppercase tracking-wider"
            }
          />
        </label>
        {(note || error) && (
          <p role="alert" className="mt-3 text-sm text-amber-200">
            {note || error}
          </p>
        )}
        <button
          disabled={busy}
          className="mt-6 min-h-12 w-full rounded-xl bg-teal-300 font-semibold text-slate-950"
        >
          {busy ? "Kapcsolódás…" : "Bejelentkezés"}
        </button>
      </form>
    </main>
  );
}
export function SessionGate({ children }: { children: ReactNode }) {
  const [session, show] = useState<Session | null>(),
    [error, warn] = useState("");
  const web =
    import.meta.env.MODE !== "pwa" && !preview && !capabilities.desktop;
  async function refresh() {
    const s = await api.current();
    if (!s.id || !s.csrf) throw Error("A webes hozzáférés nincs beállítva.");
    setCsrf(s.csrf);
    show(s);
    warn("");
  }
  useEffect(() => {
    if (!web) return;
    let valid = true;
    const expired = () => {
      setCsrf("");
      show(null);
      warn("");
    };
    const check = () => {
      if (valid && !document.hidden)
        void refresh().catch((e) => {
          if (valid) {
            show(null);
            warn(failure(e).error);
          }
        });
    };
    window.addEventListener("session-expired", expired);
    window.addEventListener("online", check);
    window.addEventListener("pageshow", check);
    document.addEventListener("visibilitychange", check);
    check();
    return () => {
      valid = false;
      window.removeEventListener("session-expired", expired);
      window.removeEventListener("online", check);
      window.removeEventListener("pageshow", check);
      document.removeEventListener("visibilitychange", check);
    };
  }, [web]);
  useEffect(() => {
    if (!session) return;
    const timer = setInterval(() => {
      if (Date.now() >= session.expires * 1000) {
        setCsrf("");
        show(null);
      } else if (!document.hidden) void refresh().catch(() => {});
    }, 30000);
    return () => clearInterval(timer);
  }, [session?.id]);
  if (!web) return children;
  if (session === undefined) return <p className="p-8">Kapcsolódás…</p>;
  if (!session) return <Login refresh={refresh} error={error} />;
  return (
    <Context.Provider value={{ session, refresh }}>
      <div key={session.id} className="contents">
        {children}
      </div>
    </Context.Provider>
  );
}
