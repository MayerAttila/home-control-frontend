import { saveHousehold } from "../../household";
import { api } from "../../platform";
import { useState, useEffect } from "react";
import {
  type Device,
  type Result,
  type TvAction,
} from "../../services/desktop";
function readSaved(): Device[] {
  try {
    if (localStorage.lgDevices) return JSON.parse(localStorage.lgDevices);
  } catch {}
  return localStorage.tvIp
    ? [
        {
          id: localStorage.tvIp,
          name: "LG webOS",
          ip: localStorage.tvIp,
          mac: localStorage.tvMac,
        },
      ]
    : [];
}
export function useTelevision({ visible }: { visible: boolean }) {
  const [saved, setSaved] = useState(readSaved);
  const [found, setFound] = useState<Device[]>([]);
  const [id, setId] = useState(
    localStorage.lgSelected || localStorage.tvIp || "",
  );
  const [busy, setBusy] = useState("");
  const [result, setResult] = useState<Result>({});
  const [scanning, setScanning] = useState(false);
  const devices = found
    .map((d) => ({
      ...d,
      mac: saved.find((s) => s.id === d.id || s.ip === d.ip)?.mac,
    }))
    .concat(
      saved
        .filter((s) => !found.some((d) => s.id === d.id || s.ip === d.ip))
        .map((s) => ({ ...s, mac: s.mac })),
    );
  const selected =
    devices.find((d) => d.id === id) ||
    devices.find((d) => d.ip === saved.find((s) => s.id === id)?.ip);
  async function scan(quiet = false) {
    if (scanning || busy) return;
    if (!quiet) {
      setScanning(true);
      setResult({});
    }
    try {
      const reply = await api.devices.tv("discover", "", "");
      setFound(reply.devices || []);
    } catch {
      if (!quiet) setResult({ error: "Nem sikerült elindítani a keresést." });
    } finally {
      if (!quiet) setScanning(false);
    }
  }
  const refresh = () => scan();
  useEffect(() => {
    if (!visible || busy || scanning) return;
    const timer = setInterval(() => {
      if (!document.hidden) void scan(true);
    }, 90000);
    return () => clearInterval(timer);
  }, [visible, busy, scanning]);
  useEffect(() => {
    if (visible) void refresh();
  }, [visible]);
  async function send(action: TvAction, device: Device | undefined = selected) {
    if (!device) return;
    setBusy(action);
    setResult({});
    try {
      const reply = await api.devices.tv(action, device.ip, device.mac || "");
      setResult(reply);
      if (reply.message) {
        const next = [
          { ...device, mac: reply.mac || device.mac },
          ...saved.filter((s) => s.id !== device.id && s.ip !== device.ip),
        ];
        setSaved(next);
        localStorage.lgDevices = JSON.stringify(next);
        setId(device.id);
        localStorage.lgSelected = device.id;
        void saveHousehold();
      }
    } catch {
      setResult({
        error: "A vezérlés nem érhető el. Indítsd újra az alkalmazást.",
      });
    } finally {
      setBusy("");
    }
  }
  return {
    found,
    devices,
    selected,
    busy,
    result,
    scanning,
    refresh,
    send,
    setId: (value: string) => {
      localStorage.lgSelected = value;
      void saveHousehold();
      setId(value);
    },
  };
}
