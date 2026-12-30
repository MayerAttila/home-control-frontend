import { useService } from "../../ServerState";
import { useState } from "react";
import { FiServer, FiRefreshCw, FiSmartphone, FiCopy } from "react-icons/fi";
import { button } from "../media/library";
export type Status = {
  cpu: number;
  memory: number;
  gpu: number | null;
  temp: number | null;
  total: number;
  free: number;
  uptime: number;
  services: { name: string; online: boolean }[];
  connected: boolean;
  remote: string;
};
const box = "rounded-2xl border border-white/10 bg-slate-800/50 p-5";
function Meter({
  name,
  value,
  label,
}: {
  name: string;
  value: number | null;
  label?: string;
}) {
  return (
    <div className={box}>
      <p className="text-sm text-slate-400">{name}</p>
      <p className="my-3 text-xl font-semibold">
        {label ?? (value === null ? "Nincs adat" : Math.round(value) + "%")}
      </p>
      <div className="h-1.5 overflow-hidden rounded-full bg-slate-700">
        <div
          className={
            "h-full " + ((value || 0) > 90 ? "bg-amber-300" : "bg-teal-300")
          }
          style={{ width: Math.min(100, Math.max(0, value || 0)) + "%" }}
        />
      </div>
    </div>
  );
}
export function Server() {
  const [copied, copy] = useState(false);
  const {
    data,
    error: problem,
    isFetching: busy,
    refetch,
  } = useService<{ server?: Status; error?: string }>("jetson", true, 15000);
  const server = data?.server,
    error = problem?.message;
  const gb = (n: number) =>
    (n / 2 ** 30).toLocaleString("hu-HU", { maximumFractionDigits: 1 }) +
    " GiB";
  return (
    <section className="space-y-5">
      <header className="flex items-center justify-between md:min-h-11 md:pr-14">
        <h1 className="flex items-center gap-3 text-2xl font-semibold">
          <FiServer className="text-teal-300" />
          Jetson
        </h1>
        <button
          className={button}
          disabled={busy}
          onClick={() => void refetch()}
        >
          <FiRefreshCw />
          Frissítés
        </button>
      </header>
      {server ? (
        <p className="text-sm text-teal-300">
          Online · {Math.floor(server.uptime / 3600)} óra{" "}
          {Math.floor(server.uptime / 60) % 60} perc üzemidő
        </p>
      ) : (
        <p role="status" className="text-sm text-slate-400">
          {error || "Kapcsolódás…"}
        </p>
      )}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Meter name="CPU" value={server?.cpu ?? null} />
        <Meter name="Memória" value={server?.memory ?? null} />
        <Meter name="GPU" value={server?.gpu ?? null} />
        <Meter
          name="Hőmérséklet"
          value={server?.temp ?? null}
          label={server?.temp != null ? server.temp + " °C" : undefined}
        />
      </div>
      <Meter
        name="Médiatár · szabad / teljes"
        value={server?.total ? 100 * (1 - server.free / server.total) : null}
        label={
          server?.total
            ? gb(server.free) + " / " + gb(server.total)
            : server
              ? "Lemez nincs csatolva"
              : "Nincs adat"
        }
      />
      <div className={box}>
        <h2 className="mb-3 font-semibold">Helyi szolgáltatások</h2>
        {(
          server?.services ??
          [
            "Jellyfin",
            "qBittorrent",
            "Seerr",
            "Radarr",
            "Sonarr",
            "Prowlarr",
          ].map((name) => ({ name, online: false }))
        ).map(({ name: n, online }) => (
          <div
            className="flex justify-between border-t border-white/5 py-3 text-sm"
            key={n}
          >
            {n}
            <span className={online ? "text-teal-300" : "text-slate-400"}>
              {!server ? "Ismeretlen" : online ? "Elérhető" : "Nem elérhető"}
            </span>
          </div>
        ))}
      </div>
      <div className={box + " space-y-3"}>
        <h2 className="flex items-center gap-2 font-semibold">
          <FiSmartphone />
          Mobilos Jellyfin · Tailscale
        </h2>
        {server?.remote ? (
          <>
            <p className="text-sm">
              Kapcsold be a telefonon a Tailscale-t ugyanazon a privát
              hálózaton. A Jellyfin appban ezt a szervercímet add meg.
            </p>
            <button
              className={button + " max-w-full break-all"}
              onClick={async () => {
                await navigator.clipboard.writeText(server.remote);
                copy(true);
              }}
            >
              <FiCopy />
              {copied ? "Másolva" : server.remote}
            </button>
          </>
        ) : (
          <p className="text-sm text-slate-400">
            {server?.connected
              ? "A Jetson csatlakozott. A Jellyfin privát HTTPS-címe még nem elérhető."
              : "A privát cím a Jetson és a Tailscale Serve beállítása után jelenik meg."}
          </p>
        )}
      </div>
    </section>
  );
}
