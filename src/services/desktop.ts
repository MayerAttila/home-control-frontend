export type Place = { lat: number; lon: number; name: string; region?: string };
export type Conditions = {
  temp: number;
  day: boolean;
  code: number;
  wind: number;
  humidity: number;
};
export type Device = { id: string; ip: string; name: string; mac?: string };
export type RemoteCommand =
  | { kind: "catalog" }
  | { kind: "key" | "launch" | "input"; value: string }
  | { kind: "volume"; value: number };
export type Shortcut = { id: string; name: string };
export type Result = {
  inputs?: Shortcut[];
  apps?: Shortcut[];
  paired?: boolean;
  online?: boolean;
  volume?: number;
  muted?: boolean;
  appId?: string;
  power?: string;
  devices?: Device[];
  mac?: string;
  message?: string;
  error?: string;
};
export type MediaResult = {
  active?: boolean;
  fetched?: boolean;
  name?: string;
  message?: string;
  error?: string;
};
declare global {
  interface Window {
    desktop: {
      weatherIpDefault: boolean;
      weather(action: "locate", ipFallback?: boolean): Promise<Place>;
      weather(action: "search", input: string): Promise<Place[]>;
      weather(action: "current", input: Place): Promise<Conditions>;
      media(
        action:
          | "jellyfin"
          | "file"
          | "file-video"
          | "file-audio"
          | "file-image"
          | "stop"
          | "status"
          | "screen"
          | "disconnect",
        ip?: string,
      ): Promise<MediaResult>;
      quit(): void;
      state(active: boolean): void;
      onStop(fn: () => void): () => void;
      tv: (
        action: TvAction | RemoteCommand,
        ip: string,
        mac: string,
      ) => Promise<Result>;
    };
  }
}
export type TvAction =
  | "status"
  | "serverStatus"
  | "jellyfinAddress"
  | "netflix"
  | "jellyfin"
  | "pair"
  | "discover"
  | "wake"
  | "off"
  | "up"
  | "down"
  | "mute"
  | "sound";
export { platform as desktop } from "../platform";
