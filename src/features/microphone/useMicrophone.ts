import { preview } from "../../platform";
import { useState, useEffect } from "react";
import { Microphone } from "./microphone";
import { desktop as api } from "../../services/desktop";
export function useMicrophone() {
  const [mic] = useState(() => new Microphone());
  const [id, setId] = useState(localStorage.input || "");
  const [inputs, setInputs] = useState<MediaDeviceInfo[]>([]);
  const [active, setActive] = useState(false);
  const [busy, setBusy] = useState(false);
  const [value, setValue] = useState(0);
  const [error, setError] = useState("");
  function stop() {
    mic.stop();
    setActive(false);
    setBusy(false);
    setValue(0);
    api.state(false);
  }
  async function refresh() {
    const all = await navigator.mediaDevices.enumerateDevices();
    setInputs(all.filter((d) => d.kind === "audioinput" && d.deviceId));
  }
  useEffect(() => {
    if (preview || !navigator.mediaDevices) return;
    void refresh();
    navigator.mediaDevices.ondevicechange = refresh;
    const unsubscribe = api.onStop(stop);
    window.addEventListener("pagehide", stop);
    return () => {
      unsubscribe();
      navigator.mediaDevices.ondevicechange = null;
      window.removeEventListener("pagehide", stop);
      mic.stop();
    };
  }, []);
  async function start() {
    setBusy(true);
    setError("");
    if (
      await mic.start(id, setValue, (msg) => {
        stop();
        setError(msg);
      })
    ) {
      setActive(true);
      api.state(true);
      void refresh();
    }
    setBusy(false);
  }
  return { active, busy, id, setId, inputs, value, error, start, stop };
}
