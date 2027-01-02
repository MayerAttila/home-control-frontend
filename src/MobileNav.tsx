import { useEffect, useRef, useState } from "react";
import { FiMoreHorizontal, FiX } from "react-icons/fi";
import type { IconType } from "react-icons";
export function MobileNav({
  allowed,
  pages,
  tab,
  open,
}: {
  allowed: (index: number) => number;
  pages: readonly (readonly [string, IconType])[];
  tab: number;
  open: (i: number) => void;
}) {
  const [more, setMore] = useState(false);
  const nav = useRef<HTMLElement>(null);
  useEffect(() => {
    if (!more) return;
    const dismiss = (e: PointerEvent) => {
      if (!nav.current?.contains(e.target as Node)) setMore(false);
    };
    const escape = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMore(false);
    };
    document.addEventListener("pointerdown", dismiss);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", dismiss);
      document.removeEventListener("keydown", escape);
    };
  }, [more]);
  useEffect(() => {
    setMore(false);
    window.scrollTo(0, 0);
  }, [tab]);
  const visible = [
    0,
    1,
    2,
    4,
    ...pages.map((_, i) => i).filter((i) => ![0, 1, 2, 4].includes(i)),
  ].filter((i) => allowed(i) > 0);
  const primary = visible.length <= 5 ? visible : visible.slice(0, 4);
  const extra = visible.slice(primary.length);
  function item(i: number) {
    const [label, Icon] = pages[i];
    return (
      <button
        key={i}
        aria-label={label}
        aria-current={tab === i ? "page" : undefined}
        className="flex min-h-14 flex-col items-center justify-center gap-1 rounded-xl min-w-0 text-[11px] font-medium text-slate-400 aria-[current=page]:bg-teal-300/10 aria-[current=page]:text-teal-200"
        onClick={() => {
          open(i);
          setMore(false);
        }}
      >
        <Icon className="size-[21px]" />
        {(
          { 0: "Otthon", 1: "TV", 4: "Felfedezés", 7: "Fiókok" } as Record<
            number,
            string
          >
        )[i] || label}
      </button>
    );
  }
  return (
    <nav
      ref={nav}
      aria-label="Főmenü"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-white/10 bg-[#101825]/95 px-2 pt-1.5 shadow-2xl backdrop-blur-xl md:hidden"
      style={{ paddingBottom: "max(6px, env(safe-area-inset-bottom))" }}
    >
      {more && (
        <div
          id="more-pages"
          className="grid gap-1 border-b border-white/10 py-2 grid-cols-3"
        >
          {extra.map(item)}
        </div>
      )}
      <div className="grid auto-cols-fr grid-flow-col gap-1">
        {primary.map(item)}
        {extra.length > 0 && (
          <button
            aria-expanded={more}
            aria-controls="more-pages"
            className={
              "flex min-h-14 flex-col items-center justify-center gap-1 rounded-xl text-[11px] " +
              (more || !primary.includes(tab)
                ? "bg-teal-300/10 text-teal-200"
                : "text-slate-400")
            }
            onClick={() => setMore(!more)}
          >
            {more ? (
              <FiX className="size-5" />
            ) : (
              <FiMoreHorizontal className="size-5" />
            )}
            Továbbiak
          </button>
        )}
      </div>
    </nav>
  );
}
