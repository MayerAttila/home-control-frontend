import { saveHousehold } from "../household";
import { api, platform, capabilities, preview } from "../platform";
import { useEffect, useState } from "react";
import {
  FiCloud,
  FiCloudDrizzle,
  FiCloudLightning,
  FiCloudRain,
  FiCloudSnow,
  FiDroplet,
  FiMapPin,
  FiMoon,
  FiNavigation,
  FiRefreshCw,
  FiSearch,
  FiSun,
  FiWind,
  FiX,
} from "react-icons/fi";
import { type Place, type Conditions } from "../services/desktop";

function describe({ code, day }: Conditions) {
  if (code === 0) return [day ? FiSun : FiMoon, "Derült"] as const;
  if (code <= 3)
    return [
      FiCloud,
      ["", "Gyengén felhős", "Gomolyfelhős", "Borult"][code],
    ] as const;
  if (code <= 48) return [FiCloud, "Köd"] as const;
  if (code >= 95) return [FiCloudLightning, "Zivatar"] as const;
  if ((code >= 71 && code <= 77) || code === 85 || code === 86)
    return [FiCloudSnow, "Havazás"] as const;
  if ([56, 57, 66, 67].includes(code))
    return [FiCloudRain, "Ónos eső"] as const;
  if (code <= 55) return [FiCloudDrizzle, "Szitálás"] as const;
  return [FiCloudRain, code >= 80 ? "Zápor" : "Eső"] as const;
}
const key = "homeWeatherPlace";
function saved(): Place | null {
  try {
    const p = JSON.parse(localStorage.getItem(key) || "null");
    if (
      typeof p?.name === "string" &&
      Number.isFinite(p.lat) &&
      Number.isFinite(p.lon)
    )
      return p;
  } catch {}
  return null;
}
const btn =
  "flex items-center justify-center gap-2 rounded-xl bg-white/10 p-2.5 text-sm hover:bg-white/15";
export function Weather({ visible }: { visible: boolean }) {
  const [place, select] = useState(saved);
  const [ipFallback] = useState(() =>
    localStorage.weatherIp === undefined
      ? platform.weatherIpDefault
      : localStorage.weatherIp === "yes",
  );
  const [automatic, auto] = useState(
    () =>
      (!saved() &&
        (capabilities.desktop ||
          preview ||
          localStorage.weatherAuto === "on") &&
        localStorage.weatherAuto !== "off") ||
      saved()?.name === "Jelenlegi hely",
  );
  const [locating, locatingNow] = useState(false);
  useEffect(() => {
    if (!automatic || !visible) return;
    let valid = true;
    async function detect() {
      if (document.hidden) return;
      locatingNow(true);
      try {
        const p = await api.weather("locate", ipFallback);
        if (valid) {
          select(p);
          fail("");
        }
      } catch {
        if (valid) fail("A helymeghatározás sikertelen. Válassz települést.");
      } finally {
        if (valid) locatingNow(false);
      }
    }
    void detect();
    const timer = setInterval(detect, 1800000);
    return () => {
      valid = false;
      clearInterval(timer);
    };
  }, [automatic, visible, ipFallback]);
  const [data, set] = useState<Conditions>();
  const [error, fail] = useState("");
  const [draft, change] = useState<string | null>(null);
  function toggleEditor() {
    change(null);
    list([]);
    notify("");
    toggle(!open);
  }
  const [open, toggle] = useState(false);
  const [places, list] = useState<Place[]>([]);
  const [working, work] = useState(false);
  const [stamp, time] = useState(0);
  const [retry, refresh] = useState(0);
  const [notice, notify] = useState("");
  useEffect(() => {
    if (!place || !visible) return;
    let valid = true,
      pending = false;
    const location = place;
    async function load() {
      if (document.hidden || pending) return;
      pending = true;
      try {
        const value = await api.weather("current", location);
        if (valid) {
          set(value);
          time(Date.now());
          fail("");
        }
      } catch {
        if (valid) fail("A frissítés nem sikerült.");
      } finally {
        pending = false;
      }
    }
    let last = 0;
    function check() {
      if (!document.hidden && Date.now() - last >= 900000) {
        last = Date.now();
        void load();
      }
    }
    check();
    const interval = setInterval(check, 60000);
    document.addEventListener("visibilitychange", check);
    return () => {
      valid = false;
      clearInterval(interval);
      document.removeEventListener("visibilitychange", check);
    };
  }, [place, visible, retry]);
  function save(p: Place | null, automaticMode = false) {
    auto(automaticMode);
    locatingNow(false);
    localStorage.weatherAuto = automaticMode ? "on" : "off";
    if (automaticMode) localStorage.removeItem(key);
    else if (p) localStorage.setItem(key, JSON.stringify(p));
    else localStorage.removeItem(key);
    void saveHousehold();
    select(p);
    set(undefined);
    fail("");
    time(0);
    toggle(false);
    list([]);
    notify("");
  }
  async function find(query?: string) {
    work(true);
    notify("");
    list([]);
    try {
      if (query === undefined)
        save(await api.weather("locate", ipFallback), true);
      else {
        const results = await api.weather("search", query);
        list(results);
        if (!results.length) notify("Nincs találat. Próbálj másik települést.");
      }
    } catch {
      notify(
        query === undefined
          ? "A Windows nem adott helyadatot. Keress településre, vagy engedélyezd a helymeghatározást a Windowsban."
          : "A keresés sikertelen. Ellenőrizd az internetkapcsolatot.",
      );
    } finally {
      work(false);
    }
  }
  const [Icon, label] = data ? describe(data) : [FiMapPin, ""];
  return (
    <div className="relative border-t border-white/10 bg-[#092833]/95 px-5 py-3 text-sm text-slate-100">
      <div className="flex flex-wrap items-center justify-between gap-3 lg:flex-nowrap">
        <div className="flex min-w-0 items-center gap-3 whitespace-nowrap">
          <Icon className="size-6 shrink-0 text-teal-200" />
          {data && <strong className="text-xl">{data.temp} °C</strong>}
          <span className="truncate text-slate-300">
            {data
              ? label
              : locating
                ? "Helymeghatározás…"
                : !place
                  ? "Időjárás beállítása"
                  : error
                    ? "Nincs adat"
                    : "Frissítés…"}
          </span>
        </div>
        {data && (
          <div className="flex shrink-0 items-center gap-4 text-slate-200">
            <span className="flex items-center gap-1">
              <FiWind />
              {data.wind} km/h
            </span>
            <span className="flex items-center gap-1">
              <FiDroplet />
              {data.humidity}%
            </span>
          </div>
        )}
        <div className="flex shrink-0 items-center gap-2 text-xs text-teal-100/80">
          {!!stamp &&
            new Date(stamp).toLocaleTimeString("hu-HU", {
              hour: "2-digit",
              minute: "2-digit",
            })}
          {place && (
            <button
              aria-label="Időjárás frissítése"
              className="p-1"
              onClick={() => refresh((n) => n + 1)}
            >
              <FiRefreshCw />
            </button>
          )}
          <button
            className={btn}
            id="weather-place"
            aria-expanded={open}
            aria-label="Hely módosítása"
            onClick={toggleEditor}
          >
            {open ? <FiX /> : <FiMapPin />}
          </button>
        </div>
      </div>
      {error && (
        <p role="status" className="mt-2 text-amber-200">
          {error}
        </p>
      )}
      {open && (
        <fieldset
          disabled={working}
          className="mt-4 space-y-3 border-t border-white/10 pt-4"
        >
          <form
            className="flex flex-wrap gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              void find(
                String(new FormData(e.currentTarget).get("city")).trim(),
              );
            }}
          >
            <input
              required
              minLength={2}
              maxLength={80}
              name="city"
              value={
                draft ??
                (place?.name === "Jelenlegi hely" ? "" : (place?.name ?? ""))
              }
              onChange={(e) => {
                change(e.target.value);
                list([]);
                notify("");
              }}
              onFocus={(e) => e.target.select()}
              aria-label="Település"
              placeholder="Település neve"
              className="min-w-0 flex-1 rounded-xl bg-black/25 px-3 py-2 outline-teal-300"
            />
            <button className={btn} aria-label="Város keresése">
              <FiSearch />
            </button>
            <button type="button" className={btn} onClick={() => find()}>
              <FiNavigation />
              Helyem használata
            </button>
          </form>

          {places.map((p, i) => (
            <button
              className={btn + " w-full justify-start"}
              key={i}
              onClick={() => save(p)}
            >
              {p.name} · {p.region}
            </button>
          ))}
          <div role="status">{working ? "Keresés…" : notice}</div>
          {place && !automatic && (
            <button className="text-teal-200" onClick={() => save(null)}>
              Mentett hely törlése
            </button>
          )}
          <p className="text-xs text-slate-400">
            Időjárás · Open-Meteo · Települések · GeoNames (CC BY 4.0)
          </p>
        </fieldset>
      )}
    </div>
  );
}
