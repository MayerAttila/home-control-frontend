import { bridges } from "../../platform";
export type Film = {
  id: string;
  title: string;
  type: string;
  series?: string;
  year?: number;
  genres: string[];
  overview?: string;
  rating?: number;
  minutes: number;
  favorite: boolean;
  position: number;
  progress: number;
  poster?: string;
  trailer?: string;
};
export type Folder = {
  location: string;
  name: string;
  type: string;
  bytes?: number;
  unavailable?: boolean;
};
export type Disk = { drive: string; total: number; free: number; used: number };
export type Choice = {
  file: string;
  bytes: number;
  key: string;
  type: string;
  title: string;
  season: number;
  episode: number;
};
export type ImportState = {
  revision: number;
  completed: number;
  total: number;
  running: boolean;
  title: string;
  file?: string;
  warning?: boolean;
  message?: string;
};
export type Reply = {
  profiles?: { id: string; name: string }[];
  active?: string;
  managed?: boolean;
  status?: ImportState | null;
  error?: string;
  name?: string;
  code?: string;
  items?: Film[];
  resume?: Film[];
  image?: string;
  folders?: Folder[];
  disks?: Disk[];
  choices?: Choice[];
  paths?: { source: string; dest: string }[];
  finished?: string[];
  done?: boolean;
  message?: string;
};
declare global {
  interface Window {
    library: {
      onProgress: (fn: (value: ImportState | null) => void) => () => void;
      request: (action: string, payload?: object) => Promise<Reply>;
    };
  }
}
export async function request(
  action: string,
  payload?: object,
): Promise<Reply> {
  try {
    return await bridges.library.request(action, payload);
  } catch {
    return { error: "Nem sikerült kapcsolódni a klienshez." };
  }
}
export function size(bytes: number) {
  const units = ["B", "KiB", "MiB", "GiB", "TiB"];
  let i = 0;
  while (bytes >= 1024 && i < 4) {
    i++;
    bytes /= 1024;
  }
  return (
    bytes.toLocaleString("hu-HU", { maximumFractionDigits: 1 }) + " " + units[i]
  );
}
export const button =
  "inline-flex items-center justify-center gap-2 rounded-xl bg-slate-700/70 px-3 py-2 text-sm font-medium hover:bg-slate-600 aria-pressed:bg-teal-300 aria-pressed:text-slate-950";
export const input =
  "min-w-0 rounded-xl border border-slate-600 bg-slate-900 p-2 text-sm outline-teal-300";
