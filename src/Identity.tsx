import { http } from "./api/http";
const mobileAccounts = import.meta.env.MODE === "pwa";
import { useEffect, useState, type ReactNode } from "react";
import {
  FiHome,
  FiUsers,
  FiEye,
  FiEyeOff,
  FiArrowRight,
  FiArrowLeft,
  FiKey,
  FiLoader,
} from "react-icons/fi";
import { resetHousehold, restoreHousehold } from "./household";
import { button, input } from "./features/media/library";
const field =
  "mt-2 block h-12 w-full rounded-xl border border-slate-600/80 bg-slate-950/45 px-3 text-base text-white outline-none transition focus:border-teal-300 focus:ring-2 focus:ring-teal-300/15";
const pages = [
  "overview",
  "tv",
  "library",
  "downloads",
  "discover",
  "server",
  "settings",
];
const labels = [
  "Áttekintés",
  "TV",
  "Médiatár",
  "Letöltések",
  "Felfedezés",
  "Szerver",
  "Beállítások",
];
type User = {
  email?: string;
  id?: string;
  name: string;
  role: string;
  rights: Record<string, string>;
  profile?: string;
  enabled: boolean;
  seen?: number;
  sessions?: number;
};
type Result = {
  code?: string;
  user?: User | null;
  users?: User[];
  profiles?: { id: string; name: string; admin: boolean }[];
  error?: string;
  id?: string;
  local?: boolean;
};
let current: User | undefined;
export function account() {
  return current;
}
export function right(i: number) {
  if (i === 7) return current?.role === "admin" ? 2 : 0;
  if (!current || current.role === "admin") return 2;
  return (
    ({ read: 1, write: 2 } as Record<string, number>)[
      current.rights[pages[i]]
    ] || 0
  );
}
async function call(op: string, data: object = {}): Promise<Result> {
  let timer: number | undefined;
  try {
    const request = mobileAccounts
      ? http<Result>("identity", { op, ...data }, 15000)
      : (window.library.request("identity", {
          op,
          ...data,
        }) as Promise<Result>);
    if (!["login", "logout", "me", "reset", "emailRecovery"].includes(op))
      return await request;
    return await Promise.race([
      request,
      new Promise<Result>((resolve) => {
        timer = window.setTimeout(
          () =>
            resolve({
              error:
                "A kapcsolódás időtúllépés miatt megszakadt. Próbáld újra.",
            }),
          15000,
        );
      }),
    ]);
  } catch (e) {
    if (mobileAccounts) {
      if (e instanceof Error && e.name === "Error") return { error: e.message };
      if (e instanceof Error && e.name === "TimeoutError")
        return { error: "A Jetson nem válaszolt 15 másodpercen belül." };
      return {
        error:
          "Nem sikerült kapcsolódni. Ellenőrizd az otthoni Wi-Fi-t, majd frissítsd az oldalt.",
      };
    }
    return { error: "A Jetson nem elérhető." };
  } finally {
    window.clearTimeout(timer);
  }
}
export function signOut() {
  window.dispatchEvent(new Event("hc-sign-out"));
}
export function Identity({ children }: { children: ReactNode }) {
  const [remember, keep] = useState(false),
    [mailNote, inform] = useState(""),
    [manual, useCode] = useState(false),
    [reset, mode] = useState(false),
    [code, enter] = useState(""),
    [again, repeat] = useState(""),
    [shown, reveal] = useState(false);
  function toggle(next: boolean) {
    mode(next);
    useCode(false);
    inform("");
    pass("");
    repeat("");
    enter("");
    warn("");
    reveal(false);
  }
  const [attempt, recheck] = useState(0);
  const [ready, set] = useState(false),
    [name, rename] = useState(""),
    [password, pass] = useState(""),
    [error, warn] = useState(""),
    [busy, wait] = useState(true);
  useEffect(() => {
    let alive = true;
    async function check() {
      const r =
        mobileAccounts || typeof window.library?.request === "function"
          ? await call("me")
          : { local: true };
      if (!alive) return;
      if (r.error || r.user === null) {
        warn(r.error || "");
        wait(false);
        return;
      }
      current = r.user;
      if (!current || current.role === "admin") await restoreHousehold();
      else
        for (const k of Object.keys(localStorage))
          if (
            [
              "room",
              "homeDevices",
              "lgDevices",
              "lgSelected",
              "homeWeatherPlace",
              "weatherAuto",
              "weatherIp",
            ].includes(k) ||
            k.startsWith("tvApps:")
          )
            localStorage.removeItem(k);
      if (current?.role === "user" && (right(1) || right(6)))
        await restoreHousehold();
      if (alive) set(true);
    }
    void check().catch(() => {
      if (alive) {
        warn("A profil betöltése nem sikerült. Próbáld újra.");
        wait(false);
      }
    });
    return () => {
      alive = false;
    };
  }, [attempt]);
  useEffect(() => {
    if (!ready || !current) return;
    let active = true;
    async function end(remote: boolean) {
      if (!active) return;
      active = false;
      clearInterval(t);
      set(false);
      wait(true);
      rename("");
      keep(false);
      reveal(false);
      pass("");
      warn("");
      current = undefined;
      resetHousehold();
      sessionStorage.removeItem("hc.activePage");
      if (!remote) {
        const result = await call("logout");
        if (result.error)
          warn(
            "Helyben kijelentkeztél. A Jetson nem igazolta vissza a munkamenet lezárását.",
          );
      }
      wait(false);
    }
    const logout = () => void end(false);
    window.addEventListener("hc-sign-out", logout);
    const t = setInterval(async () => {
      const r = await call("me");
      if (active && !r.error && r.user?.id !== current?.id) void end(true);
    }, 15000);
    return () => {
      active = false;
      clearInterval(t);
      window.removeEventListener("hc-sign-out", logout);
    };
  }, [ready]);
  if (ready) return children;
  return (
    <main className="grid min-h-dvh place-items-center bg-[radial-gradient(ellipse_at_top,#103337,transparent_65%)] px-4 py-4">
      <form
        className="w-full max-w-[420px] space-y-4 rounded-3xl border border-white/10 bg-[#131d2b] p-6 text-sm font-medium shadow-2xl shadow-black/30 sm:p-7 [&_button]:cursor-pointer"
        onSubmit={async (e) => {
          e.preventDefault();
          if (busy) return;
          wait(true);
          warn("");
          if (reset && !manual) {
            const r = await call("emailRecovery", { name });
            if (r.error) warn(r.error);
            else
              inform(
                "Ha a fiókhoz tartozik e-mail-cím, elküldjük rá a hivatkozást. Ellenőrizd a levélszemét mappát is.",
              );
            wait(false);
            return;
          }
          if (reset) {
            if (password !== again) {
              warn("A két jelszó eltér.");
              wait(false);
              return;
            }
            const result = await call("reset", { name, password, code });
            if (result.error) warn(result.error);
            else {
              toggle(false);
              warn("Jelszó módosítva. Jelentkezz be az új jelszóval.");
            }
            wait(false);
            return;
          }
          const r = await call("login", { name, password, remember });
          pass("");
          if (r.user) recheck((n) => n + 1);
          else {
            warn(r.error || "Nem sikerült belépni.");
            wait(false);
          }
        }}
      >
        <header className="space-y-4">
          <div className="flex items-center gap-3 text-lg font-semibold">
            <FiHome className="size-10 rounded-xl bg-teal-300 p-2 text-slate-950" />
            Home Control
          </div>
          <h1 className="text-2xl font-semibold tracking-tight">
            {reset ? "Jelszó helyreállítása" : "Bejelentkezés"}
          </h1>
        </header>
        {reset && (
          <div className="rounded-2xl bg-teal-300/5 p-4 text-slate-300">
            <div className="flex gap-3">
              <FiKey className="mt-1 size-4 shrink-0 text-teal-300" />
              <p>
                {manual
                  ? "Írd be az admintól kapott kódot és az új jelszavadat."
                  : "A levél gombját a párosított laptopon nyisd meg 15 percen belül. A Home Control maradjon megnyitva."}
              </p>
            </div>
            <details className="mt-2 pl-7 text-xs leading-5">
              <summary className="cursor-pointer text-teal-300">
                Én vagyok az admin
              </summary>
              Futtasd a Jetson SSH-termináljában, majd add meg a
              felhasználónevedet.
              <code className="mt-2 block select-all break-all rounded-lg bg-slate-950/60 p-2">
                cd ~/.local/share/home-control/api &amp;&amp; (set -a &amp;&amp;
                . ~/.config/home-control/https/django.env &amp;&amp;
                venv/bin/python identity.py recovery)
              </code>
            </details>
          </div>
        )}
        <label className="block text-slate-300">
          Felhasználónév
          <input
            autoComplete="username"
            required
            className={field}
            value={name}
            onChange={(e) => rename(e.target.value)}
          />
        </label>
        {reset && (
          <>
            {manual && (
              <label className="block text-slate-300">
                Helyreállító kód
                <input
                  required
                  autoComplete="one-time-code"
                  className={field}
                  value={code}
                  onChange={(e) => enter(e.target.value)}
                />
              </label>
            )}
          </>
        )}
        {(!reset || manual) && (
          <>
            <div>
              <label htmlFor="hc-password" className="text-slate-300">
                {reset ? "Új jelszó" : "Jelszó"}
              </label>
              <div className="relative">
                <input
                  id="hc-password"
                  autoComplete={reset ? "new-password" : "current-password"}
                  required
                  minLength={reset ? 8 : undefined}
                  type={shown ? "text" : "password"}
                  className={field + " pr-12"}
                  placeholder={reset ? "Legalább 8 karakter" : undefined}
                  value={password}
                  onChange={(e) => pass(e.target.value)}
                />
                <button
                  type="button"
                  className="absolute inset-y-0 right-0 grid w-12 place-items-center text-slate-400 hover:text-teal-300"
                  aria-label={shown ? "Jelszó elrejtése" : "Jelszó mutatása"}
                  onClick={() => reveal(!shown)}
                >
                  {shown ? <FiEyeOff size={18} /> : <FiEye size={18} />}
                </button>
              </div>
            </div>
            {reset ? (
              <label className="block text-slate-300">
                Új jelszó újra
                <input
                  required
                  autoComplete="new-password"
                  type={shown ? "text" : "password"}
                  className={field}
                  value={again}
                  onChange={(e) => repeat(e.target.value)}
                />
              </label>
            ) : (
              <label className="flex cursor-pointer items-center gap-2.5 text-slate-300">
                <input
                  className="size-4 accent-teal-300"
                  type="checkbox"
                  checked={remember}
                  onChange={(e) => keep(e.target.checked)}
                />
                Emlékezz rám kijelentkezésig
              </label>
            )}
          </>
        )}
        {mailNote && (
          <p role="status" className="text-teal-200">
            {mailNote}
          </p>
        )}
        {error && (
          <p role="alert" className="text-amber-200">
            {error}
          </p>
        )}
        <button
          disabled={busy}
          type="submit"
          className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-teal-300 font-semibold text-slate-950 transition hover:bg-teal-200 disabled:opacity-60"
        >
          {busy
            ? "Kapcsolódás…"
            : reset
              ? manual
                ? "Új jelszó mentése"
                : "Hivatkozás kérése e-mailben"
              : "Bejelentkezés"}
          {busy ? (
            <FiLoader className="animate-spin" />
          ) : (
            <FiArrowRight size={17} />
          )}
        </button>
        {reset && (
          <button
            type="button"
            id="manual-code"
            disabled={busy}
            className="w-full text-slate-300 hover:underline"
            onClick={() => {
              useCode(!manual);
              warn("");
              inform("");
              enter("");
              pass("");
              repeat("");
            }}
          >
            {manual ? "Inkább e-mailt kérek" : "Van adminisztrátori kódom"}
          </button>
        )}
        <button
          type="button"
          disabled={busy}
          id="toggle-recovery"
          className="flex w-full items-center justify-center gap-2 text-sm text-teal-300 hover:underline"
          onClick={() => toggle(!reset)}
        >
          {reset && <FiArrowLeft />}
          {reset ? "Vissza a belépéshez" : "Elfelejtettem a jelszavam"}
        </button>
      </form>
    </main>
  );
}
const blank: User = { name: "", role: "user", rights: {}, enabled: true };
export function Users() {
  const [users, list] = useState<User[]>([]),
    [u, edit] = useState<User>(blank),
    [profiles, options] = useState<Result["profiles"]>([]),
    [password, pass] = useState(""),
    [message, say] = useState(""),
    [busy, wait] = useState(false),
    [create, show] = useState(false),
    [visible, setVisible] = useState(false),
    [jf, setJf] = useState(""),
    [jp, setJp] = useState("");
  async function refresh() {
    const [a, b] = await Promise.all([call("list"), call("profiles")]);
    list(a.users || []);
    options(b.profiles || []);
    if (a.error || b.error) say(a.error || b.error || "");
  }
  useEffect(() => {
    void refresh();
  }, []);
  function select(row: User) {
    edit(row);
    pass("");
    show(false);
    setJp("");
    setJf("");
    setVisible(false);
    say("");
  }
  const self = !!u.id && u.id === current?.id;
  return (
    <section className="space-y-5">
      <h1 className="flex items-center gap-3 text-2xl font-semibold">
        <FiUsers className="text-teal-300" />
        Felhasználók
      </h1>
      <div className="grid gap-5 lg:grid-cols-[minmax(230px,1fr)_2fr]">
        <div className="space-y-2">
          <button className={button + " w-full"} onClick={() => select(blank)}>
            + Új felhasználó
          </button>
          {users.map((row) => (
            <button
              key={row.id}
              aria-pressed={row.id === u.id}
              onClick={() => select(row)}
              className="w-full rounded-2xl border border-white/10 bg-[#151f2f] p-4 text-left aria-pressed:border-teal-300"
            >
              <strong>{row.name}</strong>
              <p className="text-sm text-slate-400">
                {row.enabled ? row.role : "Letiltva"} · {row.sessions}{" "}
                munkamenet
              </p>
              <p className="text-xs text-slate-400">
                {row.seen
                  ? new Date(row.seen * 1000).toLocaleString("hu-HU")
                  : "Még nem lépett be"}
              </p>
            </button>
          ))}
        </div>
        <div className="space-y-4 rounded-3xl border border-white/10 bg-[#151f2f] p-5">
          <h2 className="text-lg font-semibold">
            {u.id ? "Fiók szerkesztése" : "Új fiók"}
          </h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <label>
              Felhasználónév
              <input
                className={input + " w-full"}
                value={u.name}
                onChange={(e) => edit({ ...u, name: e.target.value })}
              />
            </label>
            <label>
              {u.id ? "Új jelszó (opcionális)" : "Jelszó (legalább 8 karakter)"}
              <input
                type="password"
                autoComplete="new-password"
                className={input + " w-full"}
                value={password}
                onChange={(e) => pass(e.target.value)}
              />
            </label>
            <label className="sm:col-span-2">
              Helyreállítási e-mail-cím
              <input
                type="email"
                autoComplete="off"
                className={input + " w-full"}
                value={u.email || ""}
                onChange={(e) => edit({ ...u, email: e.target.value })}
              />
            </label>
            <label>
              Szerepkör
              <select
                disabled={self}
                className={input + " w-full"}
                value={u.role}
                onChange={(e) => edit({ ...u, role: e.target.value })}
              >
                <option value="user">User</option>
                <option value="admin">Admin</option>
              </select>
            </label>
            <label>
              Jellyfin-profil
              <select
                disabled={self}
                className={input + " w-full"}
                value={u.profile || ""}
                onChange={(e) => edit({ ...u, profile: e.target.value })}
              >
                <option value="">Nincs társítva</option>
                {profiles
                  ?.filter((p) => !p.admin || u.role === "admin")
                  .map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
              </select>
            </label>
          </div>
          {!self && (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <label>
                <input
                  type="checkbox"
                  checked={u.enabled}
                  onChange={(e) => edit({ ...u, enabled: e.target.checked })}
                />{" "}
                Aktív fiók
              </label>
              <button
                className="text-sm text-teal-300"
                onClick={() => show(!create)}
              >
                + Új Jellyfin-profil
              </button>
            </div>
          )}
          {create && (
            <div className="grid gap-2">
              <input
                className={input}
                placeholder="Jellyfin-név"
                value={jf}
                onChange={(e) => setJf(e.target.value)}
              />
              <input
                className={input}
                type="password"
                autoComplete="new-password"
                placeholder="Külön Jellyfin-jelszó"
                value={jp}
                onChange={(e) => setJp(e.target.value)}
              />
              <label>
                <input
                  type="checkbox"
                  checked={visible}
                  onChange={(e) => setVisible(e.target.checked)}
                />{" "}
                A profil neve jelenjen meg a Jellyfin bejelentkezési képernyőjén
              </label>
              <button
                className={button}
                disabled={busy}
                onClick={async () => {
                  wait(true);
                  const r = await call("createProfile", {
                    visible,
                    name: jf,
                    password: jp,
                  });
                  setJp("");
                  if (r.id) {
                    edit({ ...u, profile: r.id });
                    show(false);
                    await refresh();
                  }
                  say(
                    r.error ||
                      "A Jellyfin-profil létrejött. A társításhoz mentsd a fiókot.",
                  );
                  wait(false);
                }}
              >
                Profil létrehozása a Jellyfinben
              </button>
            </div>
          )}
          {u.role === "user" ? (
            pages.map((page, i) => (
              <div
                key={page}
                className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-3"
              >
                <span>{labels[i]}</span>
                <div className="flex rounded-xl bg-slate-950/60 p-1">
                  {["none", "read", "write"].map((r, j) => (
                    <button
                      key={r}
                      aria-pressed={(u.rights[page] || "none") === r}
                      className="rounded-lg px-3 py-2 text-sm text-slate-400 aria-pressed:bg-teal-300/15 aria-pressed:text-teal-200"
                      onClick={() =>
                        edit({ ...u, rights: { ...u.rights, [page]: r } })
                      }
                    >
                      {["Rejtett", "Olvasás", "Írás"][j]}
                    </button>
                  ))}
                </div>
              </div>
            ))
          ) : (
            <p>Teljes hozzáférés minden oldalhoz.</p>
          )}
          <p role="status" className="select-text break-all text-amber-200">
            {message}
          </p>
          <div className="flex flex-wrap gap-3">
            <button
              className="rounded-xl bg-teal-300 px-5 py-3 font-semibold text-slate-950"
              disabled={busy}
              onClick={async () => {
                wait(true);
                const r = await call("save", { ...u, password });
                if (!r.error) {
                  if (self) return signOut();
                  select(blank);
                  await refresh();
                }
                say(r.error || "Mentve");
                wait(false);
              }}
            >
              Mentés
            </button>
            {u.id && u.enabled && (
              <button
                className={button}
                disabled={busy}
                onClick={async () => {
                  const r = await call("recovery", { id: u.id });
                  say(
                    r.code
                      ? "Helyreállító kód (" + u.name + ", 15 perc) " + r.code
                      : r.error || "Nem sikerült kódot kérni.",
                  );
                }}
              >
                Helyreállító kód
              </button>
            )}
            {u.id && !self && (
              <button
                className={button}
                disabled={busy}
                onClick={async () => {
                  const r = await call("revoke", { id: u.id });
                  await refresh();
                  say(r.error || "Kijelentkeztetve");
                }}
              >
                Összes munkamenet lezárása
              </button>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
