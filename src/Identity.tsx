import { useEffect, useState, type ReactNode } from "react";
import { FiShield, FiUsers } from "react-icons/fi";
import { resetHousehold, restoreHousehold } from "./household";
import { button, input } from "./features/media/library";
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
    const request = window.library.request("identity", {
      op,
      ...data,
    }) as Promise<Result>;
    if (!["login", "logout", "me", "reset"].includes(op)) return await request;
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
  } catch {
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
    [reset, mode] = useState(false),
    [code, enter] = useState(""),
    [again, repeat] = useState(""),
    [shown, reveal] = useState(false);
  function toggle(next: boolean) {
    mode(next);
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
        typeof window.library?.request === "function"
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
    <main className="grid min-h-dvh place-items-center p-5">
      <form
        className="w-full max-w-sm space-y-5 rounded-3xl border border-white/10 bg-[#151f2f] p-7"
        onSubmit={async (e) => {
          e.preventDefault();
          if (busy) return;
          wait(true);
          warn("");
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
        <FiShield className="size-9 text-teal-300" />
        <h1 className="text-2xl font-semibold">Home Control</h1>
        <label className="block">
          Felhasználónév
          <input
            autoComplete="username"
            required
            className={input + " mt-2 w-full"}
            value={name}
            onChange={(e) => rename(e.target.value)}
          />
        </label>
        {reset && (
          <div className="space-y-2">
            <p className="text-sm text-slate-300">
              Kérj az admintól egy 15 percig érvényes helyreállító kódot.
            </p>
            <details className="text-sm text-slate-400">
              <summary>Én vagyok az admin</summary>A Jetson SSH-termináljában
              futtasd ezt a parancsot, majd írd be a felhasználónevedet.
              <code className="mt-2 block break-all select-all">
                cd ~/.local/share/home-control/api &amp;&amp; (set -a &amp;&amp;
                . ~/.config/home-control/https/django.env &amp;&amp;
                venv/bin/python identity.py recovery)
              </code>
            </details>
            <label className="block">
              Helyreállító kód
              <input
                required
                autoComplete="one-time-code"
                className={input + " mt-2 w-full"}
                value={code}
                onChange={(e) => enter(e.target.value)}
              />
            </label>
          </div>
        )}
        <label className="block">
          {reset ? "Új jelszó (legalább 8 karakter)" : "Jelszó"}
          <input
            autoComplete={reset ? "new-password" : "current-password"}
            required
            minLength={reset ? 8 : undefined}
            type={shown ? "text" : "password"}
            className={input + " mt-2 w-full"}
            value={password}
            onChange={(e) => pass(e.target.value)}
          />
        </label>
        {reset && (
          <label className="block">
            Új jelszó újra
            <input
              required
              autoComplete="new-password"
              type={shown ? "text" : "password"}
              className={input + " mt-2 w-full"}
              value={again}
              onChange={(e) => repeat(e.target.value)}
            />
          </label>
        )}
        <div className="flex flex-wrap gap-3 text-sm text-slate-300">
          {!reset && (
            <label>
              <input
                className="accent-teal-300"
                type="checkbox"
                checked={remember}
                onChange={(e) => keep(e.target.checked)}
              />{" "}
              Emlékezz rám kijelentkezésig
            </label>
          )}
          <label>
            <input
              type="checkbox"
              className="accent-teal-300"
              checked={shown}
              onChange={(e) => reveal(e.target.checked)}
            />{" "}
            Jelszó mutatása
          </label>
        </div>
        {error && (
          <p role="alert" className="text-amber-200">
            {error}
          </p>
        )}
        <button
          disabled={busy}
          className="w-full rounded-xl bg-teal-300 p-3 font-semibold text-slate-950 disabled:opacity-50"
        >
          {busy
            ? "Kapcsolódás…"
            : reset
              ? "Új jelszó mentése"
              : "Bejelentkezés"}
        </button>
        <button
          type="button"
          disabled={busy}
          className="w-full text-sm text-teal-300"
          onClick={() => toggle(!reset)}
        >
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
