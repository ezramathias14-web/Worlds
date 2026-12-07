// First-person exploration: pointer-lock mouse look, WASD movement, sprint,
// and jumping with a simple ground clamp. Renders the exact scene document
// being edited (or the published scene when viewing someone else's world).

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { PointerLockControls } from "@react-three/drei";
import type { SceneDoc } from "../lib/scene";
import { SceneContents } from "./WorldCanvas";

const EYE_HEIGHT = 1.7;
const WALK_SPEED = 6;
const SPRINT_SPEED = 11;
const GRAVITY = 22;
const JUMP_VELOCITY = 8.5;

function Player({ start }: { start: [number, number, number] }) {
  const camera = useThree((s) => s.camera);
  const keys = useRef<Record<string, boolean>>({});
  const velocityY = useRef(0);
  const position = useRef(new THREE.Vector3(start[0], Math.max(start[1], EYE_HEIGHT), start[2]));
  const initialized = useRef(false);

  useEffect(() => {
    if (!initialized.current) {
      camera.position.copy(position.current);
      initialized.current = true;
    }
    const down = (e: KeyboardEvent) => {
      keys.current[e.code] = true;
    };
    const up = (e: KeyboardEvent) => {
      keys.current[e.code] = false;
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
    };
  }, [camera]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const k = keys.current;
    const speed = k["ShiftLeft"] || k["ShiftRight"] ? SPRINT_SPEED : WALK_SPEED;

    const forward = new THREE.Vector3();
    camera.getWorldDirection(forward);
    forward.y = 0;
    forward.normalize();
    const right = new THREE.Vector3().crossVectors(forward, new THREE.Vector3(0, 1, 0));

    const move = new THREE.Vector3();
    if (k["KeyW"] || k["ArrowUp"]) move.add(forward);
    if (k["KeyS"] || k["ArrowDown"]) move.sub(forward);
    if (k["KeyA"] || k["ArrowLeft"]) move.sub(right);
    if (k["KeyD"] || k["ArrowRight"]) move.add(right);
    if (move.lengthSq() > 0) {
      move.normalize().multiplyScalar(speed * dt);
      position.current.add(move);
    }

    // Ground collision: simple clamp with gravity + jump.
    const groundY = EYE_HEIGHT;
    if ((k["Space"]) && position.current.y <= groundY + 0.01 && velocityY.current === 0) {
      velocityY.current = JUMP_VELOCITY;
    }
    if (position.current.y > groundY || velocityY.current > 0) {
      velocityY.current -= GRAVITY * dt;
      position.current.y += velocityY.current * dt;
      if (position.current.y <= groundY) {
        position.current.y = groundY;
        velocityY.current = 0;
      }
    }

    // Keep the player inside a generous world bound.
    const bound = 220;
    position.current.x = THREE.MathUtils.clamp(position.current.x, -bound, bound);
    position.current.z = THREE.MathUtils.clamp(position.current.z, -bound, bound);

    camera.position.copy(position.current);
  });

  return null;
}

export function ExploreCanvas({
  scene,
  active,
  onLockChange,
}: {
  scene: SceneDoc;
  active: boolean;
  onLockChange: (locked: boolean) => void;
}) {
  const [fov] = useState(68);
  const start: [number, number, number] = [
    scene.camera.target[0],
    EYE_HEIGHT,
    scene.camera.target[2] + 10,
  ];

  return (
    <Canvas
      shadows={scene.environment.shadows ? "soft" : false}
      dpr={[1, 1.75]}
      camera={{ position: start, fov, near: 0.1, far: 800 }}
      gl={{ antialias: true }}
    >
      <SceneContents scene={scene} />
      {active && (
        <>
          <Player start={start} />
          <PointerLockControls
            onLock={() => onLockChange(true)}
            onUnlock={() => onLockChange(false)}
            selector="#explore-lock-btn"
          />
        </>
      )}
    </Canvas>
  );
}
