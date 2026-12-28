import { useEffect, useRef, useState } from "react";
import { FiMoreHorizontal, FiX } from "react-icons/fi";
import type { IconType } from "react-icons";
import { capabilities } from "./platform";
export function MobileNav({
  pages,
  tab,
  open,
}: {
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
  const primary = [0, 1, 2, 5];
  function item(i: number) {
    const [label, Icon] = pages[i];
    return (
      <button
        key={i}
        aria-label={label}
        aria-current={tab === i ? "page" : undefined}
        className="flex min-h-14 flex-col items-center justify-center gap-1 rounded-xl text-[11px] font-medium text-slate-400 aria-[current=page]:bg-teal-300/10 aria-[current=page]:text-teal-200"
        onClick={() => {
          open(i);
          setMore(false);
        }}
      >
        <Icon className="size-[21px]" />
        {(
          { 0: "Otthon", 1: "Tévé", 5: "Felfedezés" } as Record<number, string>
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
          className={
            "grid gap-1 border-b border-white/10 py-2 " +
            (capabilities.microphone ? "grid-cols-3" : "grid-cols-4")
          }
        >
          {[4, 7, 6, ...(capabilities.microphone ? [3] : []), 8].map(item)}
        </div>
      )}
      <div className="grid grid-cols-5 gap-1">
        {primary.map(item)}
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
      </div>
    </nav>
  );
}
