import { http } from "./api/http";
const mobileAccounts = import.meta.env.MODE === "pwa";
function settings(input: object) {
  return mobileAccounts
    ? http<Awaited<ReturnType<typeof window.library.request>>>(
        "household",
        input,
      )
    : window.library.request("household", input);
}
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
let label = "Jetson · Rendszergazda";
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
let generation = 0;
export function resetHousehold() {
  generation++;
  queue = Promise.resolve();
  revision = undefined;
  update("");
  for (const key of Object.keys(snapshot())) localStorage.removeItem(key);
}
export function saveHousehold() {
  if (revision === undefined) return;
  const owner = generation;
  const values = snapshot();
  queue = queue
    .then(async () => {
      if (owner !== generation || revision === undefined) return;
      update("Mentés a Jetsonra…");
      const result = await settings({
        revision,
        values,
      });
      if (owner !== generation) return;
      if (result.revision !== revision + 1) throw Error();
      revision = result.revision;
      update(label);
    })
    .catch(() => {
      if (owner !== generation) return;
      revision = undefined;
      update("Nem sikerült menteni a Jetsonra. Frissítsd az ablakot.");
    });
  return queue;
}
window.addEventListener("jellyfin-profile", async () => {
  if (!status) return;
  const owner = generation;
  await queue;
  if (owner !== generation) return;
  revision = undefined;
  await restoreHousehold();
  if (revision !== undefined) window.location.reload();
});
export async function restoreHousehold() {
  if (!mobileAccounts && !window.library?.request) return;
  const owner = generation;
  let timer: number | undefined;
  try {
    const remote = await Promise.race([
      settings({}),
      new Promise<never>((_, reject) => {
        timer = window.setTimeout(reject, 5000);
      }),
    ]);
    if (owner !== generation) return;
    if (remote.error) throw Error();
    if (!remote.role || typeof remote.revision !== "number" || !remote.values)
      return;
    if (remote.revision > 0 || remote.role === "user") {
      const current = snapshot();
      for (const key of Object.keys(current))
        if (!(key in remote.values)) localStorage.removeItem(key);
      for (const [key, value] of Object.entries(remote.values))
        localStorage.setItem(key, value);
    }
    revision = remote.revision;
    label =
      remote.role === "admin"
        ? "Jetson · Rendszergazda"
        : "Jetson · Felhasználó";
    update(label);
    if (!revision && remote.role === "admin") void saveHousehold();
  } catch {
    if (owner !== generation) return;
    update("A központi beállítások nem érhetők el. Frissítsd az ablakot.");
  } finally {
    clearTimeout(timer);
  }
}
