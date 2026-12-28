export function RoomField({
  room,
  rename,
}: {
  room: string;
  rename: (v: string) => void;
}) {
  return (
    <label className="my-6 block text-slate-300">
      Helyiség vagy gép neve
      <input
        className="mt-2 block w-full rounded-xl border border-slate-600 bg-slate-800 p-3 text-white focus:outline-teal-300 disabled:opacity-60"
        placeholder="Pl. Nappali"
        maxLength={60}
        value={room}
        onChange={(e) => rename(e.target.value)}
      />
    </label>
  );
}
