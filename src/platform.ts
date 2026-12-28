// The preview shares the dashboard but never contacts real hardware or accounts.
export const preview = import.meta.env.MODE !== "desktop";
const noop = () => {};
const unavailable = { error: "Ez a művelet az előnézetben nem elérhető." };
const weather = (async (action: string) => {
  if (action === "search") return [];
  if (action === "locate") return { name: "Budapest", lat: 47.5, lon: 19.04 };
  return { temp: 21, wind: 8, humidity: 57, code: 1, day: true };
}) as Window["desktop"]["weather"];
export const desktop: Window["desktop"] = preview
  ? {
      weather,
      weatherIpDefault: false,
      quit: noop,
      state: noop,
      onStop: () => noop,
      media: async () => unavailable,
      tv: async (action) => {
        if (action === "discover")
          return {
            devices: [
              { ip: "192.0.2.10", id: "demo", name: "Nappali · LG webOS" },
            ],
          };
        if (action === "status" || action === "serverStatus")
          return { paired: true, online: true, power: "on", volume: 20 };
        return unavailable;
      },
    }
  : window.desktop;
export const bridges: Pick<Window, "library" | "downloads"> = preview
  ? {
      downloads: async () => ({ offline: true }),
      library: {
        onProgress: () => noop,
        request: async (action) => {
          if (action === "profile") return { active: "demo", name: "Demó" };
          if (action === "personal")
            return {
              owner: "demo",
              today: new Date().toLocaleDateString("sv-SE"),
              cards: [],
              events: [],
              alerts: [],
              fresh: [],
              enabled: false,
              available: false,
              loading: false,
              note: "",
            };
          if (action === "overview") return { items: [], resume: [] };
          if (action === "nowPlaying") return {};
          return unavailable;
        },
      },
    }
  : { library: window.library, downloads: window.downloads };

export const videoBase = preview
  ? "/api/v1/media/video/"
  : "hcvideo://library/";
