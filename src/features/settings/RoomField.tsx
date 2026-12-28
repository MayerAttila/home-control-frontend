import { useState } from "react";
export function RoomField() {
  const [room, setRoom] = useState(localStorage.room || "");
  return (
    <label className="my-6 block text-slate-300">
      Helyiség vagy gép neve
      <input
        className="mt-2 block w-full rounded-xl border border-slate-600 bg-slate-800 p-3 text-white focus:outline-teal-300 disabled:opacity-60"
        placeholder="Pl. Nappali"
        value={room}
        onChange={(e) => setRoom((localStorage.room = e.target.value))}
      />
    </label>
  );
}
