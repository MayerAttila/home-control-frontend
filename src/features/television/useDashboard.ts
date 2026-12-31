import { saveHousehold } from "../../household";
import { api } from "../../platform";
import { useEffect, useState } from "react";
import { type Device, type Result } from "../../services/desktop";
export type Pref = { name?: string; room?: string; favorite?: boolean };
export function useDashboard(
  devices: Device[],
  busy: string,
  visible: boolean,
) {
  const [states, set] = useState<
    Record<string, Result & { checkedAt?: number }>
  >({});
  const [prefs, save] = useState<Record<string, Pref>>(() => {
    try {
      return JSON.parse(localStorage.homeDevices || "{}") ?? {};
    } catch {
      return {};
    }
  });
  function update(id: string, value: Pref) {
    const next = { ...prefs, [id]: { ...prefs[id], ...value } };
    localStorage.homeDevices = JSON.stringify(next);
    void saveHousehold();
    save(next);
  }
  const ips = devices
    .map((d) => d.ip)
    .sort()
    .join(",");
  useEffect(() => {
    if (!visible || busy) return;
    let closed = false,
      running = false,
      timer: number;
    async function poll() {
      if (document.hidden || running || closed) return;
      running = true;
      window.clearTimeout(timer);
      const addresses = ["server", ...(ips ? ips.split(",") : [])];
      await Promise.all(
        addresses.map(async (ip) => {
          const r = await api.devices
            .tv(ip === "server" ? "serverStatus" : "status", ip, "")
            .catch((): Result => ({ error: "Állapot ismeretlen" }));
          if (closed) return;
          const checkedAt = Date.now();
          set((prev) => ({
            ...prev,
            [ip]: r.error
              ? { error: r.error, checkedAt: prev[ip]?.checkedAt }
              : { ...r, checkedAt },
          }));
        }),
      );
      running = false;
      if (!closed) timer = window.setTimeout(poll, 12000);
    }
    void poll();
    document.addEventListener("visibilitychange", poll);
    return () => {
      closed = true;
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", poll);
    };
  }, [ips, busy, visible]);
  return { states, prefs, update };
}
