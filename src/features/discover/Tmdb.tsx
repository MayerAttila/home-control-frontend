import { useState } from "react";
import { request, button, input } from "../media/library";
export function Tmdb({
  connected,
  refresh,
}: {
  connected: boolean;
  refresh: () => void;
}) {
  const [editing, edit] = useState(false),
    [busy, wait] = useState(false),
    [error, warn] = useState("");
  async function update(token?: string) {
    wait(true);
    warn("");
    const r = await request(token ? "tmdbSave" : "tmdbRemove", { token });
    wait(false);
    if (r.error) {
      warn(r.error);
      return;
    }
    edit(false);
    refresh();
  }
  return (
    <div className="ml-auto">
      <button
        type="button"
        className="text-sm text-teal-300"
        aria-expanded={editing}
        onClick={() => edit(!editing)}
      >
        {connected ? "TMDB beállításai" : "TMDB csatlakoztatása"}
      </button>
      {editing && (
        <form
          className="mt-3 space-y-3 rounded-2xl border border-white/10 bg-slate-800 p-4"
          onSubmit={(e) => {
            e.preventDefault();
            const token = String(
              new FormData(e.currentTarget).get("token"),
            ).trim();
            if (token) void update(token);
          }}
        >
          <p className="text-sm">
            A TMDB-fiókodban másold ki az API Read Access Token vagy az API Key
            értékét. Az app titkosítva menti ezen a gépen.
          </p>
          <button
            type="button"
            className="text-sm text-teal-300"
            onClick={async () => {
              const r = await request("tmdbSettings");
              warn(r.error || "");
            }}
          >
            TMDB API-beállítások megnyitása ↗
          </button>
          <div className="flex flex-wrap gap-2">
            <input
              className={input + " flex-1"}
              type="password"
              placeholder="Token vagy API-kulcs"
              name="token"
              autoComplete="off"
              required
              maxLength={4096}
              aria-label="TMDB token vagy API-kulcs"
            />
            <button className={button} disabled={busy}>
              {busy ? "Ellenőrzés…" : "Ellenőrzés és mentés"}
            </button>
            {connected && (
              <button
                type="button"
                disabled={busy}
                className={button}
                onClick={() => update()}
              >
                Kulcs törlése
              </button>
            )}
          </div>
          {error && (
            <p role="alert" className="text-rose-300">
              {error}
            </p>
          )}
        </form>
      )}
    </div>
  );
}
