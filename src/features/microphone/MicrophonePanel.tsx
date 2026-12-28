import { FiMic, FiMicOff } from "react-icons/fi";
import type { useMicrophone } from "./useMicrophone";
export function MicrophonePanel({
  active,
  busy,
  id,
  setId,
  inputs,
  value,
  error,
  start,
  stop,
}: ReturnType<typeof useMicrophone>) {
  return (
    <>
      <label className="my-6 block text-slate-300">
        Mikrofon
        <select
          className="mt-2 block w-full rounded-xl border border-slate-600 bg-slate-800 p-3 text-white focus:outline-teal-300 disabled:opacity-60"
          disabled={active || busy}
          value={id}
          onChange={(e) => setId((localStorage.input = e.target.value))}
        >
          <option value="">Rendszer alapértelmezése</option>
          {id && !inputs.some((d) => d.deviceId === id) && (
            <option value={id}>Mentett bemenet</option>
          )}
          {inputs.map((d, i) => (
            <option key={d.deviceId} value={d.deviceId}>
              {d.label || "Mikrofon " + (i + 1)}
            </option>
          ))}
        </select>
      </label>
      <section className="mb-5 text-slate-300">
        <header className="flex items-center justify-between">
          Jelszint <b className="text-teal-300 tabular-nums">{value}%</b>
        </header>
        <progress
          className="mt-3 h-2.5 w-full accent-teal-300"
          max="100"
          value={value}
        />
      </section>
      <button
        className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl p-3 font-semibold [&_svg]:size-5 bg-teal-300 text-teal-950 hover:bg-teal-200 disabled:opacity-60"
        id="mic"
        disabled={busy}
        onClick={active ? stop : start}
      >
        {active ? <FiMicOff /> : <FiMic />}
        {busy
          ? "Indítás…"
          : active
            ? "Mikrofon leállítása"
            : "Mikrofon bekapcsolása"}
      </button>
      <p
        className={
          error ? "my-4 text-sm text-rose-300" : "my-4 text-sm text-slate-400"
        }
        role="status"
      >
        {error ||
          "A jelszint mérése helyben történik. Az ablak bezárásakor a mérés a háttérben folytatódik."}
      </p>
    </>
  );
}
