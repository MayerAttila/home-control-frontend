import { useSyncExternalStore } from "react";

const keys = [
  "homeDevices",
  "room",
  "lgDevices",
  "lgSelected",
  "weatherAuto",
  "weatherIp",
  "homeWeatherPlace",
];
function snapshot(): Record<string, string> {
  const values: Record<string, string> = {};
  for (const k of Object.keys(localStorage)) {
    if (keys.includes(k) || /^tvApps:[\w.:-]{1,128}$/.test(k))
      values[k] = localStorage.getItem(k)!;
  }
  return values;
}
let revision: number | undefined;
let status = "";
const listeners = new Set<() => void>();
function subscribe(fn: () => void) {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}
export function useHousehold() {
  return useSyncExternalStore(subscribe, () => status);
}
function update(text: string) {
  status = text;
  for (const fn of listeners) fn();
}
let queue = Promise.resolve();
export function saveHousehold() {
  if (revision === undefined) return;
  const values = snapshot();
  queue = queue
    .then(async () => {
      if (revision === undefined) return;
      update("Mentés a Jetsonra…");
      const result = await window.library.request("household", {
        revision,
        values,
      });
      if (result.revision !== revision + 1) throw Error();
      revision = result.revision;
      update("Jetson · Rendszergazda");
    })
    .catch(() => {
      revision = undefined;
      update("Nem sikerült menteni a Jetsonra. Frissítsd az ablakot.");
    });
  return queue;
}
window.addEventListener("jellyfin-profile", async () => {
  if (!status) return;
  await queue;
  revision = undefined;
  await restoreHousehold();
  if (revision !== undefined) window.location.reload();
});
export async function restoreHousehold() {
  if (!window.library?.request) return;
  let timer: number | undefined;
  try {
    const remote = await Promise.race([
      window.library.request("household", {}),
      new Promise<never>((_, reject) => {
        timer = window.setTimeout(reject, 5000);
      }),
    ]);
    if (remote.error) throw Error();
    if (
      remote.role !== "admin" ||
      typeof remote.revision !== "number" ||
      !remote.values
    )
      return;
    if (remote.revision > 0) {
      const current = snapshot();
      for (const key of Object.keys(current))
        if (!(key in remote.values)) localStorage.removeItem(key);
      for (const [key, value] of Object.entries(remote.values))
        localStorage.setItem(key, value);
    }
    revision = remote.revision;
    update("Jetson · Rendszergazda");
    if (!revision) void saveHousehold();
  } catch {
    update("A központi beállítások nem érhetők el. Frissítsd az ablakot.");
  } finally {
    clearTimeout(timer);
  }
}
