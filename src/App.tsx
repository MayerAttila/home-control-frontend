import { Users, right, account, signOut } from "./Identity";
import { FiUsers, FiLogOut } from "react-icons/fi";
import { saveHousehold } from "./household";
import { Inbox } from "./features/calendar/Inbox";
import { Settings } from "./features/settings/Settings";
import { MobileNav } from "./MobileNav";
import { SessionButton } from "./SessionGate";
import { preview, capabilities } from "./platform";
import { ServerState } from "./ServerState";
import { Releases } from "./features/calendar/Releases";
import { PlaybackProvider } from "./features/media/Playback";
import { Server } from "./features/server/Server";
import { Discover } from "./features/discover/Discover";
import { Downloads, type DownloadState } from "./features/downloads/Downloads";
import { ImportStatus } from "./features/media/ImportStatus";
import { Library } from "./features/media/MediaLibrary";
import { JellyfinLink } from "./features/media/Media";
import { useTelevision } from "./features/television/useTelevision";
import { useState, useEffect } from "react";
import {
  FiSettings,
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
import { useMicrophone } from "./features/microphone/useMicrophone";
import { Dashboard } from "./Dashboard";
const pages = [
  ["Áttekintés", FiGrid],
  ["TV", FiTv],
  ["Médiatár", FiPlayCircle],
  ["Letöltések", FiDownload],
  ["Felfedezés", FiCompass],
  ["Szerver", FiServer],
  ["Beállítások", FiSettings],
  ["Felhasználók", FiUsers],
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
      open(3);
    };
    window.addEventListener("open-download", jump);
    return () => window.removeEventListener("open-download", jump);
  }, []);
  const [railDismissed, dismissRail] = useState(false);
  const [requested, navigate] = useState(() => {
    const saved = sessionStorage.getItem("hc.activePage");
    if (saved === "Távirányító") return 1;
    if (saved === "Média") return 2;
    if (saved === "Mikrofon") return 6;
    if (saved === "Naptár") return 4;
    const index = pages.findIndex(([label]) => label === saved);
    return index < 0 ? 0 : index;
  });
  const tab = right(requested)
    ? requested
    : pages.findIndex((_, i) => right(i) > 0);
  function open(i: number) {
    if (right(i)) navigate(i);
  }
  useEffect(() => {
    if (tab < 0) return;
    sessionStorage.setItem("hc.activePage", pages[tab][0]);
  }, [tab]);
  const [savedRequest, showSaved] = useState(0);
  function openSaved() {
    showSaved((x) => x + 1);
    open(4);
  }
  const [room, setRoom] = useState(() => localStorage.room || "");
  function rename(value: string) {
    localStorage.room = value;
    void saveHousehold();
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
  if (tab < 0)
    return (
      <main className="p-8">
        Nincs elérhető oldal.{" "}
        <button onClick={() => void signOut()}>Kijelentkezés</button>
      </main>
    );
  return (
    <ServerState key={profileRevision}>
      <PlaybackProvider device={remote.selected}>
        <main
          data-web={!capabilities.desktop || undefined}
          className="min-h-dvh w-full text-[15px] md:flex [&_button:enabled]:cursor-pointer [&_button:disabled]:opacity-50 [&_button]:transition-colors"
        >
          <div className="contents md:sticky md:top-0 md:z-30 md:block md:h-dvh md:w-18 md:shrink-0">
            <aside
              onMouseLeave={() => dismissRail(false)}
              data-dismissed={railDismissed || undefined}
              className="group/rail border-white/10 bg-[#101825] p-4 md:flex md:h-full md:w-18 md:flex-col md:overflow-x-hidden md:overflow-y-auto md:border-r md:px-3 md:py-5 md:transition-[width,box-shadow] md:duration-200 md:ease-out md:[&:not([data-dismissed]):hover]:w-56 md:[&:not([data-dismissed]):hover]:shadow-2xl md:has-[:focus-visible]:w-56 md:has-[:focus-visible]:shadow-2xl md:[scrollbar-width:none] motion-reduce:transition-none"
            >
              <header className="flex items-center gap-2 font-semibold md:flex-col md:items-start md:gap-3">
                <div className="flex items-center gap-2 md:gap-4 md:pl-1.5">
                  <FiHome className="size-9 shrink-0 rounded-xl bg-teal-300 p-2 text-slate-950" />
                  <span className="rail-label">Home Control</span>
                </div>
                <SessionButton />
                {account() && !capabilities.desktop && (
                  <button
                    aria-label="Kijelentkezés a Home Controlból"
                    className="ml-auto flex items-center gap-2 rounded-xl px-2 text-sm text-slate-300 md:hidden"
                    onClick={() => signOut()}
                  >
                    <FiLogOut className="size-5" />
                    Kilépés
                  </button>
                )}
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
                <MobileNav
                  allowed={right}
                  pages={pages}
                  tab={tab}
                  open={open}
                />
              )}
              <nav
                className={
                  (capabilities.desktop ? "grid" : "hidden md:flex") +
                  " mt-3 grid-cols-3 sm:grid-cols-5 gap-1 md:flex md:flex-1 md:flex-col md:gap-2 md:[&>button]:shrink-0"
                }
              >
                {pages.map(
                  ([label, Icon], i) =>
                    !!right(i) && (
                      <button
                        key={i}
                        aria-pressed={tab === i}
                        className={
                          (Icon === FiSettings ? "md:mt-auto " : "") +
                          "flex flex-col items-center gap-2 rounded-xl py-3 text-[10px] sm:text-xs font-medium text-slate-400 hover:bg-white/5 aria-pressed:bg-teal-300/10 aria-pressed:text-teal-200 md:flex-row md:gap-4 md:overflow-hidden md:px-3.5 md:text-sm"
                        }
                        onClick={(event) => {
                          if (event.detail > 0) dismissRail(true);
                          open(i);
                        }}
                      >
                        <Icon className="size-5 shrink-0" />
                        <span className="rail-label">{label}</span>
                      </button>
                    ),
                )}
              </nav>
              {account() && (
                <button
                  aria-label="Kijelentkezés a Home Controlból"
                  className={
                    (capabilities.desktop ? "flex" : "hidden md:flex") +
                    " items-center gap-4 overflow-hidden rounded-xl px-3.5 py-3 text-sm text-slate-400 hover:bg-white/5"
                  }
                  onClick={() => void signOut()}
                >
                  <FiLogOut className="size-5 shrink-0" />
                  <span className="rail-label">Kijelentkezés</span>
                </button>
              )}
              {capabilities.desktop && (
                <div className="hidden pt-1 text-sm text-slate-400 md:block">
                  <button
                    className="flex w-full items-center gap-4 overflow-hidden rounded-xl px-3.5 py-3 hover:bg-white/5 hover:text-white"
                    onClick={() => {
                      mic.stop();
                      platform.quit();
                    }}
                  >
                    <FiPower className="size-5 shrink-0" />
                    <span className="rail-label">Kilépés</span>
                  </button>
                </div>
              )}
            </aside>
          </div>
          <div className="min-w-0 flex-1 p-4 md:p-5 lg:p-6 2xl:p-8">
            {preview && (
              <p
                role="status"
                className="mb-4 rounded-xl bg-teal-300/10 px-4 py-3 text-sm text-teal-200"
              >
                Böngészős előnézet · Tesztadatok
              </p>
            )}
            <div className="contents">
              <Releases open={openSaved}>
                {mic.active && tab !== 6 && (
                  <button
                    className="mb-4 flex items-center gap-2 rounded-xl bg-teal-300/10 px-4 py-2 text-teal-200"
                    onClick={mic.stop}
                  >
                    <FiMic /> Mikrofon aktív · Leállítás
                  </button>
                )}
                {right(2) === 2 && <ImportStatus />}
                <div className="relative">
                  {right(tab) === 1 && (
                    <p className="mb-3 text-sm text-teal-300">
                      Csak olvasás{tab === 2 ? " · Lejátszás engedélyezve" : ""}
                    </p>
                  )}
                  {tab === 7 && <Users />}
                  {account()?.role !== "user" && <Inbox open={open} />}
                  <div
                    inert={right(tab) === 1 && tab !== 2}
                    className="contents"
                  >
                    {tab === 6 && (
                      <Settings
                        mic={mic}
                        open={open}
                        remote={remote}
                        room={room}
                        rename={rename}
                      />
                    )}
                    {tab === 5 && <Server />}
                    {!!right(4) && (
                      <Discover
                        savedRequest={savedRequest}
                        visible={tab === 4}
                      />
                    )}
                    <div hidden={tab !== 3}>
                      {!!right(3) && (
                        <>
                          <Downloads
                            focus={focus}
                            page={tab === 3}
                            visible={tab === 3 || tab === 0}
                            overview={updateDownloads}
                          />
                        </>
                      )}
                    </div>
                    <div hidden={tab !== 0}>
                      {!!right(0) && (
                        <>
                          <Dashboard
                            downloads={downloads}
                            remote={remote}
                            open={open}
                            visible={tab === 0}
                          />
                        </>
                      )}
                    </div>
                    <div hidden={tab !== 1}>
                      {!!right(1) && (
                        <>
                          <Tv remote={remote} visible={tab === 1} />
                        </>
                      )}
                    </div>
                    <div hidden={tab !== 2}>
                      {!!right(2) && (
                        <>
                          <Library visible={tab === 2} />
                          {capabilities.desktop && <JellyfinLink />}
                        </>
                      )}
                    </div>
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
