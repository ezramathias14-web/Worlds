// The editor viewport: orbit camera, grid, object picking, selection box, and
// the transform gizmo wired to the editor store. Gizmo drags stream live
// updates into the scene and commit as a single undo step on release.

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { Canvas, useThree } from "@react-three/fiber";
import { Grid, OrbitControls, TransformControls } from "@react-three/drei";
import { useEditorStore } from "../lib/store";
import type { Vec3 } from "../lib/scene";
import { SceneContents } from "./WorldCanvas";
import { SelectionBox, useObjectNode } from "./SceneObjects";

interface ControlsLike {
  target: THREE.Vector3;
  update: () => void;
  enabled: boolean;
}

/** Camera commands the toolbar / status bar can invoke. */
export const cameraActions: {
  reset: () => void;
  focus: () => void;
  preset: (name: "perspective" | "top" | "front" | "side") => void;
} = {
  reset: () => {},
  focus: () => {},
  preset: () => {},
};

function CameraRig() {
  const camera = useThree((s) => s.camera);
  const controls = useThree((s) => s.controls) as unknown as ControlsLike | null;

  useEffect(() => {
    cameraActions.reset = () => {
      const cam = useEditorStore.getState().scene.camera;
      camera.position.set(...cam.position);
      controls?.target.set(...cam.target);
      controls?.update();
    };
    cameraActions.focus = () => {
      const state = useEditorStore.getState();
      const id = state.selectedId;
      if (!id || !controls) return;
      const node = state.scene.objects.find((o) => o.id === id);
      if (!node) return;
      const center = new THREE.Vector3(...node.position);
      center.y += 0.8;
      const dir = camera.position.clone().sub(controls.target).normalize();
      const dist = 9;
      camera.position.copy(center).add(dir.multiplyScalar(dist));
      controls.target.copy(center);
      controls.update();
    };
    cameraActions.preset = (name) => {
      if (!controls) return;
      const target = new THREE.Vector3(0, 1, 0);
      const pos: Record<string, Vec3> = {
        perspective: [14, 10, 14],
        top: [0, 30, 0.01],
        front: [0, 4, 22],
        side: [22, 4, 0],
      };
      const p: Vec3 = pos[name] ?? [14, 10, 14];
      camera.position.set(p[0], p[1], p[2]);
      controls.target.copy(target);
      controls.update();
    };
  }, [camera, controls]);

  return null;
}

function Gizmo() {
  const selectedId = useEditorStore((s) => s.selectedId);
  const mode = useEditorStore((s) => s.mode);
  const snap = useEditorStore((s) => s.snap);
  const space = useEditorStore((s) => s.transformSpace);
  const node = useObjectNode(selectedId);
  const setOrbitEnabled = useEditorStore((s) => s.setOrbitEnabled);
  const [dragging, setDragging] = useState(false);

  if (!node || mode === "select" || !selectedId) return null;

  return (
    <TransformControls
      object={node}
      mode={mode}
      space={space}
      translationSnap={snap ? 0.5 : null}
      rotationSnap={snap ? Math.PI / 12 : null}
      scaleSnap={snap ? 0.1 : null}
      onMouseDown={() => {
        setDragging(true);
        setOrbitEnabled(false);
        useEditorStore.getState().beginDrag();
      }}
      onMouseUp={() => {
        setDragging(false);
        setOrbitEnabled(true);
        useEditorStore.getState().endDrag();
      }}
      onObjectChange={() => {
        const state = useEditorStore.getState();
        const id = state.selectedId;
        if (!id || !dragging) return;
        const n = node as THREE.Object3D;
        state.patchObject(
          id,
          {
            position: [n.position.x, n.position.y, n.position.z],
            rotation: [n.rotation.x, n.rotation.y, n.rotation.z],
            scale: [n.scale.x, n.scale.y, n.scale.z],
          },
          false,
        );
      }}
    />
  );
}

export function EditorViewport({ onCaptureReady }: { onCaptureReady?: (capture: () => string | null) => void }) {
  const scene = useEditorStore((s) => s.scene);
  const select = useEditorStore((s) => s.select);
  const orbitEnabled = useEditorStore((s) => s.orbitEnabled);
  const selectedId = useEditorStore((s) => s.selectedId);
  const downPos = useRef<{ x: number; y: number } | null>(null);
  const canvasWrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!onCaptureReady) return;
    onCaptureReady(() => {
      const canvas = canvasWrapRef.current?.querySelector("canvas");
      if (!canvas) return null;
      try {
        const thumb = document.createElement("canvas");
        const scale = 480 / canvas.width;
        thumb.width = 480;
        thumb.height = Math.max(1, Math.round(canvas.height * scale));
        const ctx2d = thumb.getContext("2d");
        if (!ctx2d) return null;
        ctx2d.drawImage(canvas, 0, 0, thumb.width, thumb.height);
        return thumb.toDataURL("image/jpeg", 0.72);
      } catch {
        return null;
      }
    });
  }, [onCaptureReady]);

  return (
    <div
      ref={canvasWrapRef}
      className="absolute inset-0"
      onPointerDown={(e) => {
        downPos.current = { x: e.clientX, y: e.clientY };
      }}
    >
      <Canvas
        shadows={scene.environment.shadows ? "soft" : false}
        dpr={[1, 1.75]}
        camera={{ position: scene.camera.position, fov: 50, near: 0.1, far: 800 }}
        gl={{ preserveDrawingBuffer: true, antialias: true }}
        onPointerMissed={(e) => {
          const d = downPos.current;
          if (d && Math.hypot(e.clientX - d.x, e.clientY - d.y) > 6) return;
          select(null);
        }}
      >
        <SceneContents scene={scene} interactive onSelect={(id) => select(id)} />
        <Grid
          infiniteGrid
          cellSize={1}
          cellColor="#2a3140"
          sectionSize={5}
          sectionColor="#46506b"
          fadeDistance={90}
          fadeStrength={1.5}
          position={[0, 0.01, 0]}
        />
        <axesHelper args={[4]} position={[0, 0.02, 0]} />
        <OrbitControls makeDefault enableDamping dampingFactor={0.12} enabled={orbitEnabled} maxPolarAngle={Math.PI * 0.495} />
        <SelectionBox targetId={selectedId} />
        <Gizmo />
        <CameraRig />
      </Canvas>
    </div>
  );
}
