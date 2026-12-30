import type { Adapter } from "../api/contracts";
import { browserNative, noop, unavailable } from "../api/contracts";
import type { Card } from "../features/discover/catalog";
const device = { ip: "192.0.2.10", id: "demo", name: "Nappali · LG webOS" };
const preferences = { downloads: true, system: true };
const demoInbox = [
  { kind: "downloads", title: "Sintel • 1080p", read: false },
  { kind: "enabled", title: "Big Buck Bunny", read: false },
  { kind: "available", title: "Tears of Steel", read: true },
].map((a, i) => ({
  ...a,
  key: String(i),
  day: new Date().toLocaleDateString("sv-SE"),
  at: Date.now() - i * 3600000,
}));
const appearance = { accent: "teal", avatar: "letter" };
let on = true,
  volume = 20,
  muted = false,
  appId = "netflix",
  cards: Card[] = [],
  enabled = true,
  available = true;
const weather = (async (action: string) => {
  if (action === "search") return [];
  if (action === "locate") return { name: "Budapest", lat: 47.5, lon: 19.04 };
  return { temp: 21, wind: 8, humidity: 57, code: 1, day: true };
}) as Adapter["weather"];
export const demo: Adapter = {
  native: browserNative,
  weather,
  weatherIpDefault: false,
  onProgress: () => noop,
  async tv(action) {
    if (action === "discover") return { devices: [device] };
    if (action === "serverStatus") return { online: true };
    if (action === "wake" || action === "netflix" || action === "jellyfin")
      on = true;
    if (action === "off") on = false;
    if (action === "mute" || action === "sound") muted = action === "mute";
    if (action === "netflix" || action === "jellyfin")
      appId = action === "netflix" ? "netflix" : "org.jellyfin.webos";
    if (action === "up" || action === "down")
      volume = Math.max(0, Math.min(100, volume + (action === "up" ? 1 : -1)));
    if (typeof action === "object") {
      if (action.kind === "volume") volume = action.value;
      if (action.kind === "launch" || action.kind === "input")
        appId = action.value;
    }
    return {
      online: on,
      paired: true,
      power: on ? "on" : "standby",
      volume,
      muted,
      appId,
      inputs: [{ id: "HDMI_1", name: "HDMI 1" }],
      apps: [{ id: "netflix", name: "Netflix" }],
      message: "Demó · Szimulált állapot",
    };
  },
  async monitor() {
    return {
      server: {
        cpu: 18,
        memory: 36,
        gpu: 9,
        temp: 42,
        total: 512 * 2 ** 30,
        free: 320 * 2 ** 30,
        uptime: 86400,
        connected: false,
        remote: "",
        services: [
          "Jellyfin",
          "qBittorrent",
          "Seerr",
          "Radarr",
          "Sonarr",
          "Prowlarr",
        ].map((name) => ({
          name,
          online: true,
        })),
      },
    };
  },
  async media(action, input) {
    const p = input as {
      keys: string[];
      read?: boolean;
      op: string;
      card: Card;
      add: boolean;
      key: string;
      value: boolean;
    };
    switch (action) {
      case "profile":
        return {
          active: "demo",
          name: "Demó",
          profiles: [{ id: "demo", name: "Demó" }],
          managed: true,
        };
      case "personal": {
        if (p.op === "appearance" && (p.key === "accent" || p.key === "avatar"))
          appearance[p.key] = String(p.value);
        if (p.op === "save") {
          cards = cards.filter((c) => c.id !== p.card.id);
          if (p.add) cards.unshift(p.card);
        }
        if (p.op === "settings") {
          if (p.key === "enabled") enabled = p.value;
          else if (p.key === "available") available = p.value;
          else if (p.key === "system" || p.key === "downloads")
            preferences[p.key] = p.value;
        }
        if (p.op === "read")
          for (const a of demoInbox)
            if (p.keys.includes(a.key)) a.read = p.read !== false;
        if (p.op === "clearRead")
          for (let i = demoInbox.length - 1; i >= 0; i--)
            if (demoInbox[i].read) demoInbox.splice(i, 1);
        const today = new Date().toLocaleDateString("sv-SE");
        return {
          ...appearance,
          ...preferences,
          inbox: [...demoInbox],
          owner: "demo",
          today,
          cards,
          events: cards.map((card) => ({ key: card.id, date: today, card })),
          alerts: [],
          fresh: [],
          enabled,
          available,
          loading: false,
          note: "",
        };
      }
      case "overview":
      case "browse":
        return { items: [], resume: [] };
      case "discover":
        return { managed: true, demo: true };
      case "discoverIds":
        return { ids: [], links: {} };
      case "storage":
        return { folders: [], disks: [] };
      case "nowPlaying":
      case "importProgress":
        return {};
      default:
        return unavailable;
    }
  },
  async releases(action) {
    return action === "jobs"
      ? { jobs: [], demo: true }
      : { ...unavailable, demo: true };
  },
  async transfers() {
    return { offline: true };
  },
};
