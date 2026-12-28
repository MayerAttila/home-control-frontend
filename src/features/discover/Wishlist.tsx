import { FiBell, FiX } from "react-icons/fi";
import { useReleases } from "../calendar/Releases";
export function Wishlist({ open }: { open: () => void }) {
  const { alerts, dismiss } = useReleases();
  const notice = alerts
    .filter((a) => a.kind === "available")
    .map((a) => a.title)
    .join(", ");
  if (!notice) return null;
  return (
    <div
      role="status"
      className="mb-4 flex items-center gap-3 rounded-xl bg-teal-300/10 p-4 text-sm text-teal-200"
    >
      <FiBell />
      <button
        onClick={() => {
          dismiss("available");
          open();
        }}
        className="min-w-0 flex-1 truncate text-left"
      >
        Elérhető a Jellyfinben · {notice}
      </button>
      <button
        aria-label="Értesítés bezárása"
        onClick={() => dismiss("available")}
      >
        <FiX />
      </button>
    </div>
  );
}
