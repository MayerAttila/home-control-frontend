export function Tabs({
  labels,
  index,
  onChange,
}: {
  labels: string[];
  index: number;
  onChange: (i: number) => void;
}) {
  return (
    <nav className="mt-5 flex rounded-xl bg-slate-800 p-1">
      {labels.map((label, i) => (
        <button
          key={label}
          aria-pressed={index === i}
          onClick={() => onChange(i)}
          className="flex-1 cursor-pointer rounded-lg py-2 text-sm font-semibold text-slate-400 aria-pressed:bg-slate-700 aria-pressed:text-teal-300"
        >
          {label}
        </button>
      ))}
    </nav>
  );
}
