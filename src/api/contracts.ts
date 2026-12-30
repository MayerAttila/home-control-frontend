import type { Reply, ImportState } from "../features/media/library";
import type { Reply as ReleaseReply } from "../features/releases/api";
import type { Item } from "../features/downloads/Downloads";
import type { Status } from "../features/server/Server";

export type MediaAction =
  | "acquisitionStatus"
  | "acquisitionRequest"
  | "browse"
  | "cancelLogin"
  | "cast"
  | "check"
  | "discover"
  | "discoverIds"
  | "episodes"
  | "favorite"
  | "login"
  | "logout"
  | "nowPlaying"
  | "personal"
  | "playItem"
  | "poster"
  | "profile"
  | "progress"
  | "selectProfile"
  | "seriesInventory"
  | "subtitle"
  | "web"
  | "overview"
  | "trailer"
  | "tmdbSettings"
  | "tmdbSave"
  | "tmdbRemove"
  | "importProgress"
  | "dismissImport"
  | "wishlistNotify"
  | "releaseNotify"
  | "preview"
  | "import"
  | "pick"
  | "pickFolder"
  | "storage";
export type ReleaseAction = "jobs" | "targets" | "add" | "search" | "control";
export type TransferAction =
  "seerr" | "list" | "connect" | "add" | "start" | "stop";
export type TransferReply = {
  seerr?: boolean;
  items?: Item[];
  offline?: boolean;
  error?: string;
};
export type MonitorReply = { server?: Status; error?: string };
export type Adapter = {
  native: Pick<Window["desktop"], "state" | "quit" | "onStop" | "media">;
  weather: Window["desktop"]["weather"];
  weatherIpDefault: boolean;
  tv: Window["desktop"]["tv"];
  monitor: () => Promise<MonitorReply>;
  media: (action: MediaAction, input?: object) => Promise<Reply>;
  onProgress: (fn: (s: ImportState | null) => void) => () => void;
  releases: (action: ReleaseAction, input?: object) => Promise<ReleaseReply>;
  transfers: (
    action: TransferAction,
    input?: unknown,
  ) => Promise<TransferReply>;
};
export const noop = () => {};
export const unavailable = { error: "Ez a funkció itt nem érhető el." };
export const browserNative: Adapter["native"] = {
  state: noop,
  quit: noop,
  onStop: () => noop,
  media: async () => unavailable,
};

export type ReleaseRequest =
  | [action: "targets" | "jobs"]
  | [
      action: "search",
      input: {
        id: string;
        title: string;
        year: string;
        season?: number;
        episode?: number;
      },
    ]
  | [action: "add", input: { releaseId: string; targetId: string }]
  | [
      action: "control",
      input: { id: string; action: "stop" | "start" | "refresh" | "clear" },
    ];
export type TransferRequest =
  | [action: "list" | "connect" | "seerr"]
  | [action: "add", input: { folder: string; bytes: ArrayBuffer }]
  | [action: "start" | "stop", input: { hash: string }];
