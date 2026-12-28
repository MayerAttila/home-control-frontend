import { useEffect, useState } from "react";
import { FiWifiOff, FiDownload, FiRefreshCw } from "react-icons/fi";
import { capabilities } from "./platform";
type InstallEvent = Event & { prompt: () => Promise<void> };
let pending: InstallEvent | undefined;
window.addEventListener("beforeinstallprompt", (event) => {
  event.preventDefault();
  pending = event as InstallEvent;
  window.dispatchEvent(new Event("install-ready"));
});
export function WebStatus() {
  const [offline, set] = useState(!navigator.onLine);
  const [install, offer] = useState<InstallEvent | undefined>(pending);
  const [update, ready] = useState<ServiceWorker>();
  useEffect(() => {
    if (capabilities.desktop) return;
    let cleanup: () => void = () => {};
    let valid = true,
      reg: ServiceWorkerRegistration | undefined;
    const availability = () => set(!navigator.onLine);
    const prompt = () => offer(pending);
    const installed = () => {
      pending = undefined;
      offer(undefined);
    };
    const check = () => {
      if (!document.hidden && navigator.onLine)
        void reg?.update().catch(() => {});
    };
    const refresh = () => window.location.reload();
    if (import.meta.env.PROD && "serviceWorker" in navigator) {
      const sw = navigator.serviceWorker;
      let controlled = !!sw.controller;
      const changed = () => {
        if (controlled) refresh();
        controlled = true;
      };
      sw.addEventListener("controllerchange", changed);
      cleanup = () => sw.removeEventListener("controllerchange", changed);
      void sw
        .register("/sw.js", { updateViaCache: "none" })
        .then((r) => {
          if (!valid) return;
          reg = r;
          const checkWaiting = () => {
            if (r.waiting && sw.controller) ready(r.waiting);
          };
          checkWaiting();
          r.addEventListener("updatefound", () => {
            const worker = r.installing;
            worker?.addEventListener("statechange", checkWaiting);
          });
        })
        .catch(() => {});
    }
    window.addEventListener("install-ready", prompt);
    window.addEventListener("appinstalled", installed);
    window.addEventListener("online", availability);
    window.addEventListener("offline", availability);
    document.addEventListener("visibilitychange", check);
    return () => {
      valid = false;
      window.removeEventListener("install-ready", prompt);
      window.removeEventListener("appinstalled", installed);
      window.removeEventListener("online", availability);
      window.removeEventListener("offline", availability);
      document.removeEventListener("visibilitychange", check);
      cleanup();
    };
  }, []);
  if (capabilities.desktop || (!offline && !update && !install)) return null;
  return (
    <div
      role="status"
      className="flex flex-wrap items-center justify-center gap-2 bg-slate-800 px-3 py-2 text-sm text-teal-200"
    >
      {offline ? (
        <>
          <FiWifiOff />
          Nincs hálózati kapcsolat
        </>
      ) : update ? (
        <button
          className="flex min-h-11 items-center gap-2"
          onClick={() => update.postMessage("activate")}
        >
          <FiRefreshCw />
          Új verzió · Újratöltés
        </button>
      ) : (
        <button
          className="flex min-h-11 items-center gap-2"
          onClick={() => {
            void install?.prompt();
            pending = undefined;
            offer(undefined);
          }}
        >
          <FiDownload />
          Telepítés
        </button>
      )}
    </div>
  );
}
