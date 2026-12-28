import type { Adapter } from "../api/contracts";
import type { Reply } from "../features/releases/api";
export function electron(): Adapter {
  const { desktop, library, downloads } = window;
  return {
    native: desktop,
    weather: desktop.weather,
    weatherIpDefault: desktop.weatherIpDefault,
    tv: desktop.tv,
    monitor: () => library.request("jetson"),
    media: library.request,
    onProgress: library.onProgress,
    transfers: downloads,
    releases: (action, input = {}) =>
      downloads("media", { action, input }) as Promise<Reply>,
  };
}
