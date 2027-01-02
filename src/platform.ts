import type { Adapter, ReleaseRequest, TransferRequest } from "./api/contracts";
import { failure } from "./api/http";
import { browser } from "./platform/browser";
import { demo } from "./platform/demo";
import { electron } from "./platform/electron";
const native = import.meta.env.MODE === "desktop";
export const preview = import.meta.env.MODE === "demo";
const transport: Adapter = native ? electron() : preview ? demo : browser;
export const capabilities = {
  desktop: native,
  mirrorScreen: native,
  localFolders: native,
  upload: !preview && import.meta.env.MODE !== "pwa",
  microphone: !preview && !!navigator.mediaDevices?.getUserMedia,
  nativeNotifications: native,
};
export const platform = {
  ...transport.native,
  onProgress: transport.onProgress,
  weatherIpDefault: transport.weatherIpDefault,
  capabilities,
};
export const videoBase = native ? "hcvideo://library/" : "/api/v1/media/video/";

function guarded<A extends unknown[], T>(call: (...args: A) => Promise<T>) {
  return async (...args: A) => {
    try {
      return await call(...args);
    } catch (e) {
      return failure(e);
    }
  };
}
const release = guarded(transport.releases) as Adapter["releases"];
const transfer = guarded(transport.transfers) as Adapter["transfers"];
export const api = {
  monitor: { getStatus: guarded(transport.monitor) },
  devices: { tv: guarded(transport.tv) as Adapter["tv"] },
  media: guarded(transport.media) as Adapter["media"],
  weather: transport.weather,
  releases: (...args: ReleaseRequest) => release(args[0], args[1]),
  transfers: (...args: TransferRequest) => transfer(args[0], args[1]),
};
