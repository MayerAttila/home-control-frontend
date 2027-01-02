import { browserNative, unavailable, type Adapter } from "../api/contracts";
import { failure, http, jelly, uncertain } from "../api/http";
import type { Place, Conditions } from "../services/desktop";
import type { Reply } from "../features/media/library";
import { api } from "../api/generated";
import type { Reply as JobReply } from "../features/releases/api";
import { uploads } from "./uploads";
const paths = {
  search: "releases/search",
  targets: "targets",
  jobs: "downloads",
  add: "downloads",
  control: "control",
};
async function weather(action: "locate", input?: boolean): Promise<Place>;
async function weather(action: "search", input: string): Promise<Place[]>;
async function weather(action: "current", input: Place): Promise<Conditions>;
async function weather(action: string, input?: boolean | string | Place) {
  if (action === "locate") {
    if (!navigator.geolocation) throw Error("Helymeghatározás nem támogatott.");
    const pos = await new Promise<GeolocationPosition>((ok, fail) =>
      navigator.geolocation.getCurrentPosition(ok, fail, {
        timeout: 8000,
        maximumAge: 600000,
      }),
    );
    return {
      name: "Jelenlegi hely",
      lat: +pos.coords.latitude.toFixed(2),
      lon: +pos.coords.longitude.toFixed(2),
    };
  }
  const value =
    typeof input === "object"
      ? { lat: +input.lat.toFixed(2), lon: +input.lon.toFixed(2) }
      : input;
  return (
    await http<{ result: Conditions | Place[] }>("weather", {
      action,
      input: value,
    })
  ).result;
}
function external(url: string) {
  const w = window.open(url, "_blank", "noopener,noreferrer");
  if (w) w.opener = null;
  return {};
}
export const browser: Adapter = {
  native: browserNative,
  weather,
  weatherIpDefault: false,
  tv: async (action, ip, mac) =>
    http(
      "devices/tv",
      { action, ip, mac },
      action === "jellyfin" || action === "netflix"
        ? 245000
        : action === "wake" || action === "pair"
          ? 70000
          : 16000,
    ),
  async monitor() {
    const s = await api.status();
    if (
      s.version !== 1 ||
      s.total === null ||
      s.free === null ||
      ![s.cpu, s.memory, s.total, s.free, s.uptime].every(Number.isFinite)
    )
      throw Error("Hibás állapotadat.");
    return {
      server: {
        ...s,
        total: s.total,
        free: s.free,
        remote: /^https:\/\/[a-z0-9.-]+\.ts\.net$/i.test(s.remote)
          ? s.remote
          : "",
        services: [
          "Jellyfin",
          "qBittorrent",
          "Seerr",
          "Radarr",
          "Sonarr",
          "Prowlarr",
        ].map((name) => ({
          name,
          online: s.services[name] === true,
        })),
      },
    };
  },
  onProgress: uploads.subscribe,
  async media(action, input = {}) {
    const p = input as { id?: string; url?: string; trailer?: boolean };
    switch (action) {
      case "storage":
        if (import.meta.env.MODE === "pwa")
          return {
            ...(await jelly<Reply>("storage", {})),
            managed: true,
            readOnly: true,
          };
        return uploads.request(action, input);
      case "pick":
      case "pickFolder":
      case "import":
      case "preview":
      case "dismissImport":
      case "importProgress":
        return uploads.request(action, input);
      case "releaseNotify":
      case "wishlistNotify":
        return {};
      case "discover": {
        const r = await http<Reply & { video?: string }>(
          "media/catalog",
          input,
        );
        if (p.trailer && !r.error)
          return r.video && /^[\w-]{11}$/.test(r.video)
            ? external("https://www.youtube.com/watch?v=" + r.video)
            : { error: "Nincs elérhető előzetes." };
        return { ...r, managed: true };
      }
      case "tmdbSave":
      case "tmdbRemove":
      case "tmdbSettings":
        return unavailable;
      case "trailer": {
        const url = new URL(p.url || "");
        return url.protocol === "https:" &&
          ["www.youtube.com", "youtube.com", "youtu.be"].includes(
            url.hostname,
          ) &&
          !url.username &&
          !url.password &&
          !url.port
          ? external(url.href)
          : unavailable;
      }
      case "web": {
        const s = await jelly<{ url: string; online: boolean }>("serverStatus");
        if (
          !s.online ||
          !/^https?:\/\/[a-z0-9.-]+(:\d+)?$/i.test(s.url) ||
          /^(localhost|127\.0\.0\.1)$/.test(new URL(s.url).hostname)
        )
          return { error: "A Jellyfin külső címe nincs beállítva." };
        return external(
          s.url +
            "/web/index.html" +
            (p.id && /^[a-f0-9]{32}$/i.test(p.id)
              ? "#!/details?id=" + p.id
              : ""),
        );
      }
      default: {
        const r = await jelly<Reply>(action, input);
        if (action === "profile") return { ...r, managed: true };
        return r;
      }
    }
  },
  async releases(action, input) {
    try {
      const result = await http<JobReply>(
        "media/" + paths[action],
        action === "jobs" || action === "targets" ? undefined : input,
      );
      if (action === "add" && !result.accepted) return { error: uncertain };
      return result;
    } catch (e) {
      return action === "add" ? { error: uncertain } : failure(e);
    }
  },
  async transfers(action, input) {
    const p = input as
      { folder?: string; bytes?: ArrayBuffer; hash?: string } | undefined;
    if (action === "list" || action === "connect") return api.transfers();
    if (action === "add") {
      if (
        !p?.folder ||
        !["movies", "series"].includes(p.folder) ||
        !(p.bytes instanceof ArrayBuffer) ||
        p.bytes.byteLength > 10485760 ||
        new Uint8Array(p.bytes)[0] !== 100
      )
        return { error: "Hibás torrentfájl." };
      try {
        const r = await http<{ accepted: boolean }>(
          "media/uploads/" + p.folder,
          p.bytes,
          95000,
        );
        return r.accepted ? {} : { error: uncertain };
      } catch {
        return { error: uncertain };
      }
    }
    if (!p?.hash || !/^[a-f0-9]{40}([a-f0-9]{24})?$/i.test(p.hash))
      return unavailable;
    await http("media/transfers/control", { id: p.hash.toLowerCase(), action });
    return {};
  },
};
