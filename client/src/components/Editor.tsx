// The 3D editor screen and the first-person explore screen.
//
// Editor: top toolbar (project name, save status, undo/redo, transform modes,
// publish), left library + hierarchy, center viewport, right inspector +
// environment, bottom status bar. Autosave is debounced off the store's
// version counter and always sends the latest scene; the save indicator
// reflects saving / saved / error honestly.

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
ArrowLeft,
Check,
ChevronDown,
Expand,
Eye,
Globe,
Loader2,
Lock,
Magnet,
Maximize,
MousePointer2,
Move3d,
Play,
Redo2,
Rotate3d,
Save,
Scale3d,
Undo2,
X,
} from "lucide-react";
import { api } from "../api";
import { actionFields } from "@hatch/space-sdk/fields" with { type: "macro" };
import type { Actions } from "../../../server/src/actions";
import { useEditorStore, type TransformMode } from "../lib/store";
import { deleteObject, duplicateObject } from "../lib/ops";
import { EditorViewport, cameraActions } from "./EditorViewport";
import { EnvironmentPanel, HierarchyPanel, InspectorPanel, LibraryPanel } from "./EditorPanels";
import { ExploreCanvas } from "./ExploreMode";
import type { View } from "./ui";

const FIELDS = actionFields<typeof Actions>();

type SaveStatus = "saved" | "unsaved" | "saving" | "error";
type MobilePanel = "library" | "hierarchy" | "inspector" | "environment" | null;

const mono = { fontFamily: "'IBM Plex Mono', monospace" } as const;

function ModeButton({
  mode,
  icon,
  label,
}: {
  mode: TransformMode;
  icon: ReactNode;
  label: string;
}) {
  const current = useEditorStore((s) => s.mode);
  const setMode = useEditorStore((s) => s.setMode);
  const active = current === mode;
  return (
    <button
      onClick={() => setMode(mode)}
      aria-label={`${label} mode`}
      aria-pressed={active}
      title={`${label} (${mode === "translate" ? "W" : mode === "rotate" ? "E" : mode === "scale" ? "R" : "V"})`}
      className={`p-2 transition-colors ${active ? "bg-[#f2f1ec] text-[#0a0a0b]" : "text-[#bababf] hover:bg-[#1b1b1f] hover:text-white"}`}
    >
      {icon}
    </button>
  );
}

export function Editor({ projectId, go }: { projectId: string; go: (v: View) => void }) {
  const queryClient = useQueryClient();
  const projectQuery = useQuery({
    queryKey: ["project", projectId],
    queryFn: async () => await api.getProject({ id: projectId }),
  });

  const load = useEditorStore((s) => s.load);
  const version = useEditorStore((s) => s.version);
  const objects = useEditorStore((s) => s.scene.objects);
  const selectedId = useEditorStore((s) => s.selectedId);
  const selectedObj = objects.find((o) => o.id === selectedId) ?? null;
  const mode = useEditorStore((s) => s.mode);
  const snap = useEditorStore((s) => s.snap);
  const setSnap = useEditorStore((s) => s.setSnap);
  const space = useEditorStore((s) => s.transformSpace);
  const setSpace = useEditorStore((s) => s.setTransformSpace);
  const past = useEditorStore((s) => s.past);
  const future = useEditorStore((s) => s.future);
  const undo = useEditorStore((s) => s.undo);
  const redo = useEditorStore((s) => s.redo);

  const [title, setTitle] = useState("");
  const [titleError, setTitleError] = useState<string | null>(null);
  const [saveStatus, setSaveStatus] = useState<SaveStatus>("saved");
  const [savedAt, setSavedAt] = useState<string>("");
  const [mobilePanel, setMobilePanel] = useState<MobilePanel>(null);
  const [publishError, setPublishError] = useState<string | null>(null);
  const [leftOpen, setLeftOpen] = useState(true);
  const [rightOpen, setRightOpen] = useState(true);

  const loadedFor = useRef<string | null>(null);
  const captureRef = useRef<(() => string | null) | null>(null);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const savingRef = useRef(false);
  const pendingSave = useRef(false);

  const project = projectQuery.data?.project;
  const isOwner = projectQuery.data?.isOwner ?? false;

  // Load the scene into the store once per project.
  useEffect(() => {
    if (projectQuery.data && loadedFor.current !== projectId) {
      loadedFor.current = projectId;
      load(projectQuery.data.scene);
      setTitle(projectQuery.data.project.title);
      setSaveStatus("saved");
    }
  }, [projectQuery.data, projectId, load]);

  const performSave = useCallback(async () => {
    if (savingRef.current) {
      pendingSave.current = true;
      return;
    }
    savingRef.current = true;
    setSaveStatus("saving");
    try {
      const scene = useEditorStore.getState().scene;
      const thumbnail = captureRef.current?.() ?? undefined;
      await api.saveScene({ id: projectId, scene, thumbnail: thumbnail ?? undefined });
      setSaveStatus("saved");
      setSavedAt(new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" }));
      queryClient.invalidateQueries({ queryKey: ["projects"] });
    } catch {
      setSaveStatus("error");
    } finally {
      savingRef.current = false;
      if (pendingSave.current) {
        pendingSave.current = false;
        void performSave();
      }
    }
  }, [projectId, queryClient]);

  // Debounced autosave on any committed or live scene change.
  useEffect(() => {
    if (version === 0 || loadedFor.current !== projectId) return;
    setSaveStatus((s) => (s === "saving" ? s : "unsaved"));
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => void performSave(), 1600);
    return () => {
      if (saveTimer.current) clearTimeout(saveTimer.current);
    };
  }, [version, projectId, performSave]);

  const saveTitle = useCallback(async () => {
    if (!project) return;
    if (!title.trim()) {
      setTitleError("The title can't be empty.");
      return;
    }
    setTitleError(null);
    if (title.trim() === project.title) return;
    try {
      await api.updateProjectMeta({ id: projectId, title: title.trim(), description: project.description });
      queryClient.invalidateQueries({ queryKey: ["project", projectId] });
      queryClient.invalidateQueries({ queryKey: ["projects"] });
    } catch {
      setPublishError("The title could not be saved.");
    }
  }, [project, title, projectId, queryClient]);

  // Keyboard shortcuts (ignored while typing in a field).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.tagName === "SELECT" || target.isContentEditable)) return;
      const state = useEditorStore.getState();
      const mod = e.metaKey || e.ctrlKey;
      if (mod && e.key.toLowerCase() === "z") {
        e.preventDefault();
        if (e.shiftKey) state.redo();
        else state.undo();
      } else if (mod && e.key.toLowerCase() === "y") {
        e.preventDefault();
        state.redo();
      } else if (mod && e.key.toLowerCase() === "d") {
        e.preventDefault();
        if (state.selectedId) duplicateObject(state.selectedId);
      } else if (mod && e.key.toLowerCase() === "s") {
        e.preventDefault();
        void performSave();
      } else if (e.key === "Delete" || e.key === "Backspace") {
        if (state.selectedId) {
          e.preventDefault();
          deleteObject(state.selectedId);
        }
      } else if (!mod && e.key.toLowerCase() === "w") state.setMode("translate");
      else if (!mod && e.key.toLowerCase() === "e") state.setMode("rotate");
      else if (!mod && e.key.toLowerCase() === "r") state.setMode("scale");
      else if (!mod && e.key.toLowerCase() === "v") state.setMode("select");
      else if (!mod && e.key.toLowerCase() === "f") cameraActions.focus();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [performSave]);

  const publish = useMutation({
    mutationFn: async () => await api.publishProject({ id: projectId }),
    onSuccess: () => {
      setPublishError(null);
      queryClient.invalidateQueries({ queryKey: ["project", projectId] });
      queryClient.invalidateQueries({ queryKey: ["worlds"] });
    },
    onError: () => setPublishError("Publishing failed. Please try again."),
  });
  const unpublish = useMutation({
    mutationFn: async () => await api.unpublishProject({ id: projectId }),
    onSuccess: () => {
      setPublishError(null);
      queryClient.invalidateQueries({ queryKey: ["project", projectId] });
      queryClient.invalidateQueries({ queryKey: ["worlds"] });
    },
    onError: () => setPublishError("Unpublishing failed. Please try again."),
  });

  if (projectQuery.isPending) {
    return (
      <div className="flex h-full items-center justify-center gap-2 text-[#9b9ba1]">
        <Loader2 size={18} className="animate-spin" /> Loading your world…
      </div>
    );
  }
  if (projectQuery.isError || !project) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-3 px-4 text-center">
        <p className="text-[15px] text-white">This project could not be opened.</p>
        <p className="text-[13px] text-[#9b9ba1]">It may have been deleted, or it belongs to another creator.</p>
        <button onClick={() => go({ name: "dashboard" })} className="mt-2 rounded bg-[#9275ff] px-4 py-2 text-[13px] font-medium text-white">
          Back to dashboard
        </button>
      </div>
    );
  }

  const statusBar = (
    <div className="flex h-8 items-center gap-4 border-t border-[#26262b] bg-[#0e0e10] px-3 font-mono text-[10.5px] text-[#9b9ba1]" style={mono}>
      <span className="truncate">
        {selectedObj ? `Selected: ${selectedObj.name}` : "No selection"}
      </span>
      <span className="hidden sm:inline">{objects.length} objects</span>
      <span className="hidden sm:inline">Mode: {mode}</span>
      <button onClick={() => setSnap(!snap)} className={`hidden items-center gap-1 sm:flex ${snap ? "text-[#64d9ff]" : "hover:text-white"}`} aria-pressed={snap} title="Toggle grid snapping">
        <Magnet size={11} /> Snap {snap ? "on" : "off"}
      </button>
      <button
        onClick={() => setSpace(space === "world" ? "local" : "world")}
        className="hidden hover:text-white md:inline"
        title="Toggle transform space"
      >
        Space: {space}
      </button>
      <span className="ml-auto flex items-center gap-1.5">
        {saveStatus === "saving" && (<><Loader2 size={11} className="animate-spin" /> Saving…</>)}
        {saveStatus === "saved" && (<><Check size={11} className="text-[#76d6a1]" /> Saved{savedAt ? ` ${savedAt}` : ""}</>)}
        {saveStatus === "unsaved" && "Unsaved changes"}
        {saveStatus === "error" && <span className="text-[#ff9d9d]">Save failed — will retry on next change</span>}
      </span>
    </div>
  );

  const panelContent = (panel: NonNullable<MobilePanel>) => {
    switch (panel) {
      case "library": return <LibraryPanel />;
      case "hierarchy": return <HierarchyPanel />;
      case "inspector": return (<><InspectorPanel /><EnvironmentPanel /></>);
      case "environment": return <EnvironmentPanel />;
    }
  };

  return (
    <div className="flex h-full flex-col bg-[#0a0a0b]">
      {/* Top toolbar */}
      <div className="flex items-center gap-1.5 border-b border-[#26262b] bg-[#121214] px-2.5 py-2">
        <button onClick={() => go({ name: "dashboard" })} aria-label="Back to dashboard" className="rounded p-2 text-[#bababf] hover:bg-[#1b1b1f] hover:text-white">
          <ArrowLeft size={16} />
        </button>
        <input
          {...FIELDS.updateProjectMeta.title}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          onBlur={() => void saveTitle()}
          onKeyDown={(e) => { if (e.key === "Enter") (e.target as HTMLInputElement).blur(); }}
          aria-label="Project title"
          className="w-40 min-w-0 border border-transparent bg-transparent px-2 py-1 text-[19px] text-white italic outline-none hover:border-[#26262b] focus:border-[#9275ff] sm:w-64"
          style={{ fontFamily: "'Instrument Serif', serif" }}
        />
        <span className="hidden font-mono text-[10px] text-[#6b6b73] lg:inline" style={mono}>
          {saveStatus === "saving" ? "SAVING…" : saveStatus === "saved" ? "ALL CHANGES SAVED" : saveStatus === "error" ? "SAVE ERROR" : "UNSAVED"}
        </span>
        <div className="mx-1 hidden h-6 w-px bg-[#26262b] sm:block" />
        <button onClick={undo} disabled={past.length === 0} aria-label="Undo" className="rounded p-2 text-[#bababf] hover:bg-[#1b1b1f] hover:text-white disabled:opacity-35">
          <Undo2 size={16} />
        </button>
        <button onClick={redo} disabled={future.length === 0} aria-label="Redo" className="rounded p-2 text-[#bababf] hover:bg-[#1b1b1f] hover:text-white disabled:opacity-35">
          <Redo2 size={16} />
        </button>
        <div className="mx-1 hidden h-6 w-px bg-[#26262b] sm:block" />
        <div className="hidden items-center gap-0.5 sm:flex" role="group" aria-label="Transform mode">
          <ModeButton mode="select" label="Select" icon={<MousePointer2 size={16} />} />
          <ModeButton mode="translate" label="Move" icon={<Move3d size={16} />} />
          <ModeButton mode="rotate" label="Rotate" icon={<Rotate3d size={16} />} />
          <ModeButton mode="scale" label="Scale" icon={<Scale3d size={16} />} />
        </div>
        <div className="ml-auto flex items-center gap-1.5">
          <button
            onClick={() => void performSave()}
            className="flex items-center gap-1.5 rounded border border-[#26262b] bg-[#1b1b1f] px-3 py-2 text-[12.5px] text-white hover:border-[#9275ff]"
          >
            <Save size={14} /> <span className="hidden sm:inline">Save</span>
          </button>
          <button
            onClick={() => go({ name: "explore", projectId, returnTo: { name: "editor", projectId } })}
            className="flex items-center gap-1.5 rounded border border-[#26262b] bg-[#1b1b1f] px-3 py-2 text-[12.5px] text-white hover:border-[#9b9ba1]"
          >
            <Play size={14} /> <span className="hidden sm:inline">Explore</span>
          </button>
          {project.visibility === "public" ? (
            <>
              <button
                onClick={() => project.publishedSlug && go({ name: "world", slug: project.publishedSlug })}
                className="hidden items-center gap-1.5 rounded border border-[#3f6212] bg-[#1a2410] px-3 py-2 text-[12.5px] text-[#b7e28a] md:flex"
              >
                <Globe size={14} /> Published
              </button>
              <button
                onClick={() => unpublish.mutate()}
                disabled={unpublish.isPending}
                className="rounded border border-[#26262b] bg-[#1b1b1f] px-3 py-2 text-[12.5px] text-[#bababf] hover:text-white disabled:opacity-60"
              >
                Unpublish
              </button>
            </>
          ) : (
            <button
              onClick={() => publish.mutate()}
              disabled={publish.isPending || !isOwner}
              className="flex items-center gap-1.5 rounded bg-[#9275ff] px-3 py-2 text-[12.5px] font-medium text-white hover:bg-[#a78dff] disabled:opacity-60"
            >
              {publish.isPending ? <Loader2 size={14} className="animate-spin" /> : <Globe size={14} />} Publish
            </button>
          )}
        </div>
      </div>
      {titleError && (
        <div className="border-b border-[#5b2330] bg-[#2a1218] px-3 py-1.5 text-[12px] text-[#ff9d9d]">{titleError}</div>
      )}
      {publishError && (
        <div className="border-b border-[#5b2330] bg-[#2a1218] px-3 py-1.5 text-[12px] text-[#ff9d9d]">{publishError}</div>
      )}

      {/* Main area */}
      <div className="relative flex min-h-0 flex-1">
        {/* Left panel (desktop) */}
        {leftOpen && (
          <aside className="hidden w-60 shrink-0 overflow-y-auto border-r border-[#26262b] bg-[#121214] lg:block">
            <LibraryPanel />
            <HierarchyPanel />
          </aside>
        )}
        <button
          onClick={() => setLeftOpen(!leftOpen)}
          aria-label={leftOpen ? "Collapse left panel" : "Expand left panel"}
          className="absolute top-2 left-2 z-20 hidden rounded border border-[#26262b] bg-[#121214]/90 p-1.5 text-[#9b9ba1] hover:text-white lg:block"
          style={{ left: leftOpen ? "15.25rem" : "0.5rem" }}
        >
          <ChevronDown size={14} className={leftOpen ? "rotate-90" : "-rotate-90"} />
        </button>

        {/* Viewport */}
        <div className="relative min-w-0 flex-1">
          <EditorViewport onCaptureReady={(capture) => { captureRef.current = capture; }} />
          {/* Camera overlay */}
          <div className="absolute top-2 right-2 z-10 flex gap-1">
            {([
              ["Reset view", () => cameraActions.reset()],
              ["Top", () => cameraActions.preset("top")],
              ["Front", () => cameraActions.preset("front")],
              ["Side", () => cameraActions.preset("side")],
              ["Focus (F)", () => cameraActions.focus()],
            ] as Array<[string, () => void]>).map(([label, fn]) => (
              <button
                key={label}
                onClick={fn}
                className="rounded border border-[#26262b] bg-[#121214]/90 px-2 py-1.5 font-mono text-[10px] text-[#bababf] hover:text-white"
                style={mono}
              >
                {label}
              </button>
            ))}
          </div>
          <div className="pointer-events-none absolute bottom-2 left-2 z-10 rounded bg-[#0a0a0b]/80 px-2 py-1 font-mono text-[10px] text-[#9b9ba1]" style={mono}>
            DRAG TO ORBIT · SCROLL TO ZOOM · CLICK OBJECT TO SELECT
          </div>

          {/* Mobile mode switch */}
          <div className="absolute bottom-2 left-1/2 z-10 flex -translate-x-1/2 gap-0.5 rounded border border-[#26262b] bg-[#121214]/95 p-0.5 sm:hidden" role="group" aria-label="Transform mode">
            <ModeButton mode="select" label="Select" icon={<MousePointer2 size={16} />} />
            <ModeButton mode="translate" label="Move" icon={<Move3d size={16} />} />
            <ModeButton mode="rotate" label="Rotate" icon={<Rotate3d size={16} />} />
            <ModeButton mode="scale" label="Scale" icon={<Scale3d size={16} />} />
          </div>

          {/* Mobile panel sheet */}
          {mobilePanel && (
            <div className="absolute inset-x-0 bottom-0 z-20 max-h-[58%] overflow-y-auto border-t border-[#26262b] bg-[#121214] lg:hidden">
              <div className="sticky top-0 flex items-center justify-between border-b border-[#26262b] bg-[#121214] px-3.5 py-2">
                <span className="font-mono text-[10px] tracking-[0.18em] text-[#9b9ba1] uppercase" style={mono}>{mobilePanel}</span>
                <button onClick={() => setMobilePanel(null)} aria-label="Close panel" className="rounded p-1.5 text-[#bababf] hover:text-white">
                  <X size={16} />
                </button>
              </div>
              {panelContent(mobilePanel)}
            </div>
          )}
        </div>

        {/* Right panel (desktop) */}
        {rightOpen && (
          <aside className="hidden w-72 shrink-0 overflow-y-auto border-l border-[#26262b] bg-[#121214] lg:block">
            <InspectorPanel />
            <EnvironmentPanel />
          </aside>
        )}
        <button
          onClick={() => setRightOpen(!rightOpen)}
          aria-label={rightOpen ? "Collapse right panel" : "Expand right panel"}
          className="absolute top-2 z-20 hidden rounded border border-[#26262b] bg-[#121214]/90 p-1.5 text-[#9b9ba1] hover:text-white lg:block"
          style={{ right: rightOpen ? "18.25rem" : "0.5rem" }}
        >
          <ChevronDown size={14} className={rightOpen ? "-rotate-90" : "rotate-90"} />
        </button>
      </div>

      {/* Mobile panel tabs */}
      <div className="flex border-t border-[#26262b] bg-[#121214] lg:hidden" role="group" aria-label="Editor panels">
        {([
          ["library", "Objects"],
          ["hierarchy", "Scene"],
          ["inspector", "Inspector"],
          ["environment", "World"],
        ] as Array<[NonNullable<MobilePanel>, string]>).map(([key, label]) => (
          <button
            key={key}
            onClick={() => setMobilePanel(mobilePanel === key ? null : key)}
            aria-pressed={mobilePanel === key}
            className={`flex-1 py-2.5 text-[12px] ${mobilePanel === key ? "text-[#9275ff]" : "text-[#bababf]"}`}
          >
            {label}
          </button>
        ))}
      </div>

      {statusBar}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Explore screen
// ---------------------------------------------------------------------------

export function ExplorePage({
  projectId,
  returnTo,
  go,
}: {
  projectId: string;
  returnTo: View;
  go: (v: View) => void;
}) {
  const projectQuery = useQuery({
    queryKey: ["project", projectId],
    queryFn: async () => await api.getProject({ id: projectId }),
  });
  const [locked, setLocked] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);

  if (projectQuery.isPending) {
    return (
      <div className="flex h-full items-center justify-center gap-2 text-[#9b9ba1]">
        <Loader2 size={18} className="animate-spin" /> Loading world…
      </div>
    );
  }
  if (projectQuery.isError || !projectQuery.data) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-3 px-4 text-center">
        <p className="text-[15px] text-white">This world could not be loaded for exploration.</p>
        <button onClick={() => go(returnTo)} className="mt-1 rounded bg-[#9275ff] px-4 py-2 text-[13px] font-medium text-white">
          Go back
        </button>
      </div>
    );
  }

  const { project, scene } = projectQuery.data;

  return (
    <div ref={wrapRef} className="relative h-full bg-black">
      <ExploreCanvas scene={scene} active onLockChange={setLocked} />
      {/* Crosshair */}
      {locked && (
        <div className="pointer-events-none absolute top-1/2 left-1/2 z-10 h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white/70" />
      )}
      {/* Top bar */}
      <div className="absolute inset-x-0 top-0 z-20 flex items-center gap-2 bg-gradient-to-b from-black/70 to-transparent px-3 py-3">
        <button
          onClick={() => go(returnTo)}
          className="flex items-center gap-1.5 rounded border border-white/20 bg-black/50 px-3 py-2 text-[12.5px] text-white hover:bg-black/70"
        >
          <ArrowLeft size={14} /> Exit explore
        </button>
        <span className="truncate text-[13.5px] font-medium text-white">{project.title}</span>
        <span className="hidden font-mono text-[10px] tracking-[0.16em] text-white/60 sm:inline" style={mono}>FIRST PERSON</span>
        <button
          onClick={() => {
            if (document.fullscreenElement) void document.exitFullscreen();
            else void wrapRef.current?.requestFullscreen?.();
          }}
          aria-label="Toggle fullscreen"
          className="ml-auto rounded border border-white/20 bg-black/50 p-2 text-white hover:bg-black/70"
        >
          <Expand size={15} />
        </button>
      </div>
      {/* Start overlay */}
      {!locked && (
        <div className="absolute inset-0 z-10 flex items-center justify-center bg-black/45 px-4">
          <div className="max-w-sm rounded-none border border-[#26262b] bg-[#121214] p-6 text-center">
            <Eye size={22} className="mx-auto mb-3 text-[#64d9ff]" />
            <h2 className="text-[27px] leading-tight text-white" style={{ fontFamily: "'Instrument Serif', serif" }}>
              Walk through <span className="italic">{project.title}</span>
            </h2>
            <p className="mt-2 text-[13px] leading-relaxed text-[#bababf]">
              Click below to take control. Move with{" "}
              <span className="font-mono text-[#f2f1ec]" style={mono}>W A S D</span>, look with the
              mouse, jump with <span className="font-mono text-[#f2f1ec]" style={mono}>Space</span>,
              sprint with <span className="font-mono text-[#f2f1ec]" style={mono}>Shift</span>. Press{" "}
              <span className="font-mono text-[#f2f1ec]" style={mono}>Esc</span> to release the mouse.
            </p>
            <button
              id="explore-lock-btn"
              className="mt-5 flex w-full items-center justify-center gap-2 rounded bg-[#9275ff] px-4 py-3 text-[14px] font-medium text-white hover:bg-[#a78dff]"
            >
              <Maximize size={16} /> Click to explore
            </button>
            <p className="mt-3 flex items-center justify-center gap-1.5 text-[11px] text-[#6b6b73]">
              <Lock size={11} /> Pointer lock needs a desktop browser for mouse look.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
