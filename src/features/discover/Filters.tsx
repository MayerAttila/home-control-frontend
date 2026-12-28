import { useState, useEffect } from "react";
import { request, input, button } from "../media/library";
type Choice = { id: number; name: string };
export type Filters = Record<string, string>;
export function FiltersBar({
  feed,
  value,
  change,
}: {
  feed: string;
  value: Filters;
  change: (f: Filters) => void;
}) {
  const [lists, set] = useState<Record<string, Choice[]>>({});
  const [error, warn] = useState("");
  useEffect(() => {
    let current = true;
    for (const options of ["genre", "provider"])
      request("discover", { feed, options }).then(
        (r: { filterOptions?: Choice[]; error?: string }) => {
          if (current) {
            if (r.error) warn(r.error);
            set((old) => ({ ...old, [options]: r.filterOptions || [] }));
          }
        },
      );
    return () => {
      current = false;
    };
  }, [feed]);
  const fields: Record<string, string> = {
    genre: "Műfaj",
    year: "Év",
    rating: "Értékelés",
    provider: "Platform",
  };
  const values: Record<string, Choice[]> = {
    ...lists,
    year: Array.from({ length: 130 }, (_, i) => {
      const id = new Date().getFullYear() + 1 - i;
      return { id, name: String(id) };
    }),
    rating: [9, 8, 7, 6, 5].map((id) => ({ id, name: "★ " + id + "+" })),
  };
  return (
    <div className="flex flex-wrap items-center gap-2">
      {Object.entries(fields).map(([k, name]) => (
        <select
          key={k}
          className={input + " max-w-44"}
          value={value[k] || ""}
          aria-label={name}
          onChange={(e) => change({ ...value, [k]: e.target.value })}
        >
          <option value="">{name}</option>
          {values[k]?.map((x) => (
            <option key={x.id} value={x.id}>
              {x.name}
            </option>
          ))}
        </select>
      ))}
      {Object.values(value).some(Boolean) && (
        <button className={button} onClick={() => change({})}>
          Törlés
        </button>
      )}
      <span className="text-xs text-slate-400">
        Magyar előfizetések · JustWatch
      </span>
      {error && <p role="alert">{error}</p>}
    </div>
  );
}
