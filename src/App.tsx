import { Inbox } from "./features/calendar/Inbox";
import { Settings } from "./features/settings/Settings";
import { MobileNav } from "./MobileNav";
import { SessionButton } from "./SessionGate";
import { preview, capabilities } from "./platform";
import { ServerState } from "./ServerState";
import { Releases } from "./features/calendar/Releases";
import { Calendar } from "./features/calendar/Calendar";
import { PlaybackProvider } from "./features/media/Playback";
import { Wishlist } from "./features/discover/Wishlist";
import { Server } from "./features/server/Server";
import { Discover } from "./features/discover/Discover";
import { Downloads, type DownloadState } from "./features/downloads/Downloads";
import { ImportStatus } from "./features/media/ImportStatus";
import { Library } from "./features/media/MediaLibrary";
import { Media } from "./features/media/Media";
import { useTelevision } from "./features/television/useTelevision";
import { useState, useEffect } from "react";
import {
  FiSettings,
  FiCalendar,
  FiServer,
  FiCompass,
  FiDownload,
  FiPower,
  FiHome,
  FiGrid,
  FiTv,
  FiPlayCircle,
  FiMic,
} from "react-icons/fi";
import { platform } from "./platform";
import Tv from "./features/television/Tv";
import { RoomField } from "./features/settings/RoomField";
import { MicrophonePanel } from "./features/microphone/MicrophonePanel";
import { useMicrophone } from "./features/microphone/useMicrophone";
import { Dashboard } from "./Dashboard";
const pages = [
  ["Áttekintés", FiGrid],
  ["Távirányító", FiTv],
  ["Média", FiPlayCircle],
  ["Mikrofon", FiMic],
  ["Letöltések", FiDownload],
  ["Felfedezés", FiCompass],
  ["Szerver", FiServer],
  ["Naptár", FiCalendar],
  ["Beállítások", FiSettings],
] as const;
export default function App() {
  const [downloads, updateDownloads] = useState<DownloadState>({
    mode: "offline",
    items: [],
    error: "",
  });
  const [focus, focusJob] = useState("");
  useEffect(() => {
    const jump = (e: Event) => {
      focusJob((e as CustomEvent<string>).detail);
      open(4);
    };
    window.addEventListener("open-download", jump);
    return () => window.removeEventListener("open-download", jump);
  }, []);
  const [bell, setBell] = useState<HTMLDivElement | null>(null);
  const [tab, open] = useState(() => {
    const saved = sessionStorage.getItem("hc.activePage");
    const index = pages.findIndex(([label]) => label === saved);
    return index < 0 || (index === 3 && !capabilities.microphone) ? 0 : index;
  });
  useEffect(() => {
    sessionStorage.setItem("hc.activePage", pages[tab][0]);
  }, [tab]);
  const [room, setRoom] = useState(() => localStorage.room || "");
  function rename(value: string) {
    localStorage.room = value;
    setRoom(value);
  }
  const remote = useTelevision({ visible: tab <= 1 });
  const mic = useMicrophone();
  const [profileRevision, resetProfile] = useState(0);
  useEffect(() => {
    const reset = () => resetProfile((value) => value + 1);
    window.addEventListener("jellyfin-profile", reset);
    return () => window.removeEventListener("jellyfin-profile", reset);
  }, []);
  return (
    <ServerState key={profileRevision}>
      <PlaybackProvider device={remote.selected}>
        <main
          data-web={!capabilities.desktop || undefined}
          className="mx-auto max-w-[1320px] text-[15px] md:flex [&_button:enabled]:cursor-pointer [&_button:disabled]:opacity-50 [&_button]:transition-colors"
        >
          <aside className="border-white/10 bg-[#101825] p-4 md:sticky md:overflow-y-auto md:top-0 md:flex md:h-screen md:w-52 md:shrink-0 md:flex-col md:border-r md:py-7">
            <header className="flex items-center gap-2 font-semibold md:flex-wrap md:mb-1">
              <FiHome className="size-9 rounded-xl bg-teal-300 p-2 text-slate-950" />{" "}
              Home Control
              <div ref={setBell} className="ml-auto md:order-last md:w-full" />
              <SessionButton />
              {capabilities.desktop && (
                <button
                  className="ml-auto md:hidden"
                  aria-label="Kilépés"
                  onClick={() => {
                    mic.stop();
                    platform.quit();
                  }}
                >
                  <FiPower />
                </button>
              )}
            </header>
            {!capabilities.desktop && (
              <MobileNav pages={pages} tab={tab} open={open} />
            )}
            <nav
              className={
                (capabilities.desktop ? "grid" : "hidden md:grid") +
                " mt-3 grid-cols-3 sm:grid-cols-5 gap-1 md:grid-cols-1 md:gap-2"
              }
            >
              {pages.map(([label, Icon], i) => (
                <button
                  key={i}
                  disabled={i === 3 && !capabilities.microphone}
                  aria-pressed={tab === i}
                  className="flex flex-col items-center gap-2 rounded-xl py-3 text-[10px] sm:text-xs font-medium text-slate-400 hover:bg-white/5 aria-pressed:bg-teal-300/10 aria-pressed:text-teal-200 md:flex-row md:gap-3 md:px-4 md:text-sm"
                  onClick={() => open(i)}
                >
                  <Icon className="size-5" />
                  {label}
                </button>
              ))}
            </nav>
            {capabilities.desktop && (
              <div className="mt-auto hidden space-y-4 px-3 text-sm text-slate-400 md:block">
                <p className={mic.active ? "text-teal-300" : ""}>
                  {mic.active ? "● Mikrofon aktív" : "○ Mikrofon ki"}
                </p>
                <button
                  className="flex items-center gap-2 py-2 hover:text-white"
                  onClick={() => {
                    mic.stop();
                    platform.quit();
                  }}
                >
                  <FiPower />
                  Kilépés
                </button>
              </div>
            )}
          </aside>
          <div className="min-w-0 flex-1 p-5 lg:p-8">
            {preview && (
              <p
                role="status"
                className="mb-4 rounded-xl bg-teal-300/10 px-4 py-3 text-sm text-teal-200"
              >
                Böngészős előnézet · Tesztadatok
              </p>
            )}
            <div className="contents">
              <Releases open={() => open(7)}>
                <Inbox target={bell} open={open} />
                <ImportStatus />
                {tab === 8 && (
                  <Settings
                    open={open}
                    remote={remote}
                    room={room}
                    rename={rename}
                  />
                )}
                {tab === 7 && <Calendar discover={() => open(5)} />}
                <Wishlist open={() => open(2)} />
                {tab === 6 && <Server />}
                <Discover visible={tab === 5} />
                <div hidden={tab !== 4}>
                  <Downloads
                    focus={focus}
                    page={tab === 4}
                    visible={tab === 4 || tab === 0}
                    overview={updateDownloads}
                  />
                </div>
                <div hidden={tab !== 0}>
                  <Dashboard
                    downloads={downloads}
                    remote={remote}
                    mic={mic}
                    open={open}
                    visible={tab === 0}
                  />
                </div>
                <div
                  className={
                    tab === 1 || tab === 2
                      ? "mx-auto max-w-[860px]"
                      : "mx-auto max-w-[580px]"
                  }
                >
                  <div hidden={tab !== 1}>
                    <Tv remote={remote} visible={tab === 1} />
                  </div>
                  <div hidden={tab !== 2}>
                    <Library visible={tab === 2} />
                    {capabilities.mirrorScreen && (
                      <>
                        <h2 className="mt-8 text-xl font-semibold">
                          Megosztás és tükrözés
                        </h2>
                        <Media
                          selected={remote.selected}
                          openTv={() => open(1)}
                        />
                      </>
                    )}
                  </div>
                  <div hidden={tab !== 3}>
                    <RoomField room={room} rename={rename} />
                    <MicrophonePanel {...mic} />
                  </div>
                </div>
              </Releases>
            </div>
          </div>
        </main>
      </PlaybackProvider>
    </ServerState>
  );
}
