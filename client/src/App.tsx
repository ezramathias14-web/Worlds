import { useCallback, useState } from "react";
import { TopNav, type View } from "./components/ui";
import { Dashboard, Gallery, Landing, Settings, Templates, WorldView } from "./components/Views";
import { Editor, ExplorePage } from "./components/Editor";

export function App() {
  const [view, setView] = useState<View>({ name: "landing" });

  const go = useCallback((v: View) => {
    setView(v);
    window.scrollTo({ top: 0 });
  }, []);

  const immersive = view.name === "editor" || view.name === "explore";

  return (
    <div className="flex h-dvh flex-col bg-[#0a0a0b] text-[#f2f1ec]">
      {!immersive && <TopNav view={view} go={go} />}
      {immersive ? (
        <div className="min-h-0 flex-1">
          {view.name === "editor" ? (
            <Editor projectId={view.projectId} go={go} />
          ) : (
            <ExplorePage projectId={view.projectId} returnTo={view.returnTo} go={go} />
          )}
        </div>
      ) : (
        <div className="min-h-0 flex-1 overflow-y-auto">
          {view.name === "landing" && <Landing go={go} />}
          {view.name === "dashboard" && <Dashboard go={go} />}
          {view.name === "templates" && <Templates go={go} />}
          {view.name === "gallery" && <Gallery go={go} />}
          {view.name === "world" && <WorldView slug={view.slug} go={go} />}
          {view.name === "settings" && <Settings go={go} />}
          <footer className="border-t border-[#26262b]">
            <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-6 font-mono text-[10.5px] tracking-[0.14em] text-[#6b6b73] sm:px-6">
              <span>
                <span className="text-[13px] tracking-normal text-[#9b9ba1]" style={{ fontFamily: "'Instrument Serif', serif" }}>WORLDS.</span>
                {"  "}— A CREATIVE TECHNOLOGY STUDIO
              </span>
              <span>BUILD BEYOND IMAGINATION</span>
            </div>
          </footer>
        </div>
      )}
    </div>
  );
}
