import { FiCheck, FiPlus, FiX } from "react-icons/fi";
import { useReleases } from "../calendar/Releases";
import { FiStar, FiMoon, FiFilm, FiMusic } from "react-icons/fi";
export const avatars = {
  star: FiStar,
  moon: FiMoon,
  film: FiFilm,
  music: FiMusic,
};
import { button, request } from "./library";
import { capabilities } from "../../platform";
import { useState } from "react";

export function QuickConnectLink() {
  const [error, setError] = useState("");
  if (!capabilities.desktop) return null;
  return (
    <div>
      <button
        className={button}
        onClick={async () => {
          const result = await request("web", { quickConnect: true });
          setError(result.error || "");
        }}
      >
        Gyorskapcsolat megnyitása a böngészőben
      </button>
      {error && <p role="alert">{error}</p>}
    </div>
  );
}
export type Profile = { id: string; name: string };
export function Avatar({
  profile,
  small = false,
}: {
  profile: Profile;
  small?: boolean;
}) {
  const prefs = useReleases();
  const Icon =
    prefs?.owner === profile.id
      ? avatars[prefs.avatar as keyof typeof avatars]
      : undefined;
  const tone = [
    "from-teal-200 to-cyan-500",
    "from-amber-200 to-orange-400",
    "from-violet-200 to-indigo-400",
    "from-rose-200 to-pink-400",
  ][Array.from(profile.name).reduce((sum, c) => sum + c.charCodeAt(0), 0) % 4];
  return (
    <span
      aria-hidden
      className={
        "inline-grid shrink-0 place-items-center bg-gradient-to-br font-bold text-slate-950 " +
        tone +
        (small ? " size-7 rounded-lg" : " size-20 rounded-2xl text-3xl")
      }
    >
      {Icon ? (
        <Icon />
      ) : (
        Array.from(profile.name.trim())[0]?.toLocaleUpperCase("hu")
      )}
    </span>
  );
}
export function Profiles({
  profiles,
  active,
  code,
  busy,
  choose,
  add,
  close,
}: {
  profiles: Profile[];
  active?: string;
  code: string;
  busy: boolean;
  choose: (id: string) => void;
  add: () => void;
  close: () => void;
}) {
  return (
    <section
      aria-label="Jellyfin-profilok"
      className="relative rounded-3xl border border-white/10 bg-slate-900 px-5 py-10 text-center"
    >
      {active && (
        <button
          aria-label="Vissza a médiatárhoz"
          className="absolute right-4 top-4 rounded-lg p-2 text-slate-400 hover:bg-white/10"
          onClick={close}
        >
          <FiX />
        </button>
      )}
      <h2 className="text-xl font-semibold">
        {code ? "Profil hozzáadása" : "Ki nézi?"}
      </h2>
      {code ? (
        <div className="mx-auto mt-4 max-w-sm space-y-4">
          <p className="text-sm text-slate-300">
            A kívánt Jellyfin-fiókban nyisd meg a Gyorskapcsolat menüt, és hagyd
            jóvá ezt a kódot.
          </p>
          <strong className="block text-3xl tracking-widest text-teal-200">
            {code}
          </strong>
          <QuickConnectLink />
          <button className={button} onClick={close}>
            Mégse
          </button>
        </div>
      ) : (
        <div className="mt-7 flex flex-wrap justify-center gap-5">
          {profiles.map((profile) => (
            <button
              key={profile.id}
              disabled={busy}
              aria-pressed={profile.id === active}
              onClick={() => choose(profile.id)}
              className="group flex w-24 flex-col items-center gap-3 text-sm text-slate-300 hover:text-white"
            >
              <span className="relative rounded-2xl group-hover:ring-2 group-hover:ring-white group-aria-pressed:ring-2 group-aria-pressed:ring-teal-300">
                <Avatar profile={profile} />
                {active === profile.id && (
                  <FiCheck className="absolute -bottom-2 -right-2 size-6 rounded-full bg-teal-300 p-1 text-slate-950" />
                )}
              </span>
              <span className="w-full truncate">{profile.name}</span>
            </button>
          ))}
          <button
            disabled={busy}
            className="flex w-28 flex-col items-center gap-3 text-sm text-slate-400 hover:text-teal-200"
            onClick={add}
          >
            <span className="grid size-20 place-items-center rounded-2xl border border-dashed border-current">
              <FiPlus className="size-7" />
            </span>
            Profil hozzáadása
          </button>
        </div>
      )}
    </section>
  );
}
