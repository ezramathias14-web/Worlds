// Editor state (Zustand). The scene document is the single source of truth for
// both the 3D viewport and every panel. History is snapshot-based but drag
// gestures are coalesced: live gizmo updates mutate the scene without pushing
// history, and one history entry is recorded when the gesture ends.

import { create } from "zustand";
import type { SceneDoc, SceneObjectDoc } from "./scene";

export type TransformMode = "select" | "translate" | "rotate" | "scale";

const HISTORY_LIMIT = 60;

interface EditorState {
  scene: SceneDoc;
  selectedId: string | null;
  mode: TransformMode;
  snap: boolean;
  transformSpace: "world" | "local";
  orbitEnabled: boolean;
  past: SceneDoc[];
  future: SceneDoc[];
  /** Increments on every scene change; drives the debounced autosave. */
  version: number;
  /** Snapshot captured when a gizmo drag begins. */
  dragSnapshot: SceneDoc | null;

  load: (scene: SceneDoc) => void;
  setMode: (mode: TransformMode) => void;
  setSnap: (snap: boolean) => void;
  setTransformSpace: (space: "world" | "local") => void;
  setOrbitEnabled: (enabled: boolean) => void;
  select: (id: string | null) => void;
  /** Apply a committed change (pushes one history entry). */
  commit: (next: SceneDoc) => void;
  /** Apply a live, uncommitted change (gizmo drag). */
  applyLive: (next: SceneDoc) => void;
  beginDrag: () => void;
  endDrag: () => void;
  undo: () => void;
  redo: () => void;
  patchObject: (id: string, patch: Partial<SceneObjectDoc>, commit?: boolean) => void;
}

function pushHistory(past: SceneDoc[], snapshot: SceneDoc): SceneDoc[] {
  const next = [...past, snapshot];
  return next.length > HISTORY_LIMIT ? next.slice(next.length - HISTORY_LIMIT) : next;
}

export const useEditorStore = create<EditorState>((set, get) => ({
  scene: { version: 1, camera: { position: [14, 10, 14], target: [0, 1, 0] }, environment: {
    background: "#0a0a0b", groundColor: "#171c26", groundSize: 120, showGround: true,
    ambientIntensity: 0.55, directionalIntensity: 1.6, directionalPosition: [12, 18, 8],
    fogColor: "#0a0a0b", fogNear: 40, fogFar: 160, exposure: 1, shadows: true,
  }, objects: [] },
  selectedId: null,
  mode: "translate",
  snap: true,
  transformSpace: "world",
  orbitEnabled: true,
  past: [],
  future: [],
  version: 0,
  dragSnapshot: null,

  load: (scene) =>
    set({ scene, selectedId: null, past: [], future: [], dragSnapshot: null, version: 0 }),

  setMode: (mode) => set({ mode }),
  setSnap: (snap) => set({ snap }),
  setTransformSpace: (transformSpace) => set({ transformSpace }),
  setOrbitEnabled: (orbitEnabled) => set({ orbitEnabled }),
  select: (id) => set({ selectedId: id }),

  commit: (next) =>
    set((s) => ({
      scene: next,
      past: pushHistory(s.past, s.scene),
      future: [],
      version: s.version + 1,
    })),

  applyLive: (next) => set((s) => ({ scene: next, version: s.version + 1 })),

  beginDrag: () => set((s) => ({ dragSnapshot: s.scene })),

  endDrag: () =>
    set((s) => {
      if (!s.dragSnapshot) return s;
      if (s.dragSnapshot === s.scene) return { dragSnapshot: null };
      return {
        past: pushHistory(s.past, s.dragSnapshot),
        future: [],
        dragSnapshot: null,
      };
    }),

  undo: () =>
    set((s) => {
      const prev = s.past[s.past.length - 1];
      if (!prev) return s;
      return {
        scene: prev,
        past: s.past.slice(0, -1),
        future: [s.scene, ...s.future].slice(0, HISTORY_LIMIT),
        version: s.version + 1,
        selectedId:
          s.selectedId && prev.objects.some((o) => o.id === s.selectedId) ? s.selectedId : null,
      };
    }),

  redo: () =>
    set((s) => {
      const next = s.future[0];
      if (!next) return s;
      return {
        scene: next,
        future: s.future.slice(1),
        past: pushHistory(s.past, s.scene),
        version: s.version + 1,
        selectedId:
          s.selectedId && next.objects.some((o) => o.id === s.selectedId) ? s.selectedId : null,
      };
    }),

  patchObject: (id, patch, commitChange = true) => {
    const s = get();
    const next: SceneDoc = {
      ...s.scene,
      objects: s.scene.objects.map((o) => (o.id === id ? { ...o, ...patch } : o)),
    };
    if (commitChange) s.commit(next);
    else s.applyLive(next);
  },
}));
