// Renders scene objects as real Three.js geometry. Primitives are single
// meshes; environment/decorative types are small procedural composites
// (a tree is a trunk + foliage, a building is a slab + lit windows, ...).
// The object's material document drives the main surfaces.

import { useEffect, useRef, useSyncExternalStore } from "react";
import * as THREE from "three";
import { useFrame, useThree } from "@react-three/fiber";
import type { SceneObjectDoc } from "../lib/scene";

/** Live registry from object id -> Three node, used by TransformControls. */
export const objectRefs = new Map<string, THREE.Object3D>();

const nodeListeners = new Set<() => void>();
function notifyNodes() {
  nodeListeners.forEach((f) => f());
}
function subscribeNodes(fn: () => void) {
  nodeListeners.add(fn);
  return () => {
    nodeListeners.delete(fn);
  };
}

/** Reactively resolve the live Three node for an object id. */
export function useObjectNode(id: string | null): THREE.Object3D | null {
  return useSyncExternalStore(subscribeNodes, () =>
    id ? (objectRefs.get(id) ?? null) : null,
  );
}

function MainMaterial({ obj }: { obj: SceneObjectDoc }) {
  const m = obj.material;
  return (
    <meshStandardMaterial
      color={m.color}
      roughness={m.roughness}
      metalness={m.metalness}
      opacity={m.opacity}
      transparent={m.transparent}
      wireframe={m.wireframe}
      emissive={m.emissive}
      emissiveIntensity={m.emissiveIntensity}
    />
  );
}

function FixedMaterial({ color, roughness = 0.85, metalness = 0 }: { color: string; roughness?: number; metalness?: number }) {
  return <meshStandardMaterial color={color} roughness={roughness} metalness={metalness} />;
}

function Geometry({ obj }: { obj: SceneObjectDoc }) {
  const cast = obj.castShadow;
  const receive = obj.receiveShadow;
  switch (obj.type) {
    case "sphere":
      return (
        <mesh castShadow={cast} receiveShadow={receive}>
          <sphereGeometry args={[0.5, 28, 20]} />
          <MainMaterial obj={obj} />
        </mesh>
      );
    case "cylinder":
      return (
        <mesh castShadow={cast} receiveShadow={receive}>
          <cylinderGeometry args={[0.5, 0.5, 1, 24]} />
          <MainMaterial obj={obj} />
        </mesh>
      );
    case "plane":
      return (
        <mesh castShadow={cast} receiveShadow={receive} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[1, 1]} />
          <meshStandardMaterial
            color={obj.material.color}
            roughness={obj.material.roughness}
            metalness={obj.material.metalness}
            opacity={obj.material.opacity}
            transparent={obj.material.transparent}
            wireframe={obj.material.wireframe}
            side={THREE.DoubleSide}
          />
        </mesh>
      );
    case "cone":
      return (
        <mesh castShadow={cast} receiveShadow={receive}>
          <coneGeometry args={[0.5, 1, 24]} />
          <MainMaterial obj={obj} />
        </mesh>
      );
    case "torus":
      return (
        <mesh castShadow={cast} receiveShadow={receive}>
          <torusGeometry args={[0.4, 0.17, 14, 28]} />
          <MainMaterial obj={obj} />
        </mesh>
      );
    case "capsule":
      return (
        <mesh castShadow={cast} receiveShadow={receive}>
          <capsuleGeometry args={[0.3, 0.42, 6, 16]} />
          <MainMaterial obj={obj} />
        </mesh>
      );
    case "tree":
      return (
        <group>
          <mesh castShadow={cast} position={[0, 0.5, 0]}>
            <cylinderGeometry args={[0.09, 0.14, 1, 8]} />
            <FixedMaterial color="#6b4a2f" roughness={0.95} />
          </mesh>
          <mesh castShadow={cast} receiveShadow={receive} position={[0, 1.55, 0]}>
            <icosahedronGeometry args={[0.85, 1]} />
            <MainMaterial obj={obj} />
          </mesh>
          <mesh castShadow={cast} position={[0.45, 1.15, 0.2]}>
            <icosahedronGeometry args={[0.5, 1]} />
            <MainMaterial obj={obj} />
          </mesh>
          <mesh castShadow={cast} position={[-0.42, 1.3, -0.25]}>
            <icosahedronGeometry args={[0.42, 1]} />
            <MainMaterial obj={obj} />
          </mesh>
        </group>
      );
    case "pine":
      return (
        <group>
          <mesh castShadow={cast} position={[0, 0.45, 0]}>
            <cylinderGeometry args={[0.08, 0.12, 0.9, 8]} />
            <FixedMaterial color="#5d4128" roughness={0.95} />
          </mesh>
          {[0, 1, 2].map((i) => (
            <mesh key={i} castShadow={cast} receiveShadow={receive} position={[0, 1.05 + i * 0.55, 0]}>
              <coneGeometry args={[0.85 - i * 0.22, 1.05, 10]} />
              <MainMaterial obj={obj} />
            </mesh>
          ))}
        </group>
      );
    case "rock":
      return (
        <mesh castShadow={cast} receiveShadow={receive} position={[0, 0.05, 0]} rotation={[0.2, 0.7, 0.1]}>
          <dodecahedronGeometry args={[0.55, 0]} />
          <MainMaterial obj={obj} />
        </mesh>
      );
    case "grass":
      return (
        <group>
          {([
            [-0.16, 0.1],
            [0.14, 0.3],
            [0, -0.14],
            [0.2, -0.05],
            [-0.08, 0.22],
          ] as Array<[number, number]>).map(([x, r], i) => (
            <mesh key={i} castShadow={cast} position={[x, 0.26, (i % 3) * 0.12 - 0.1]} rotation={[r, 0, x]}>
              <coneGeometry args={[0.09, 0.55, 6]} />
              <MainMaterial obj={obj} />
            </mesh>
          ))}
        </group>
      );
    case "mountain":
      return (
        <group>
          <mesh castShadow={cast} receiveShadow={receive} position={[0, 1.5, 0]}>
            <coneGeometry args={[2.1, 3, 7]} />
            <MainMaterial obj={obj} />
          </mesh>
          <mesh position={[0, 2.62, 0]}>
            <coneGeometry args={[0.78, 0.85, 7]} />
            <FixedMaterial color="#dfe6f2" roughness={0.9} />
          </mesh>
        </group>
      );
    case "cloud":
      return (
        <group>
          {([
            [0, 0, 0, 0.62],
            [0.62, -0.08, 0.1, 0.44],
            [-0.6, -0.06, -0.08, 0.48],
            [0.15, 0.16, -0.2, 0.4],
            [-0.2, 0.1, 0.25, 0.34],
          ] as Array<[number, number, number, number]>).map(([x, y, z, r], i) => (
              <mesh key={i} position={[x, y, z]} scale={[1, 0.62, 1]}>
                <sphereGeometry args={[r, 18, 14]} />
                <MainMaterial obj={obj} />
              </mesh>
            ),
          )}
        </group>
      );
    case "lamp":
      return (
        <group>
          <mesh castShadow={cast} position={[0, 1.1, 0]}>
            <cylinderGeometry args={[0.05, 0.07, 2.2, 8]} />
            <FixedMaterial color="#232833" roughness={0.6} metalness={0.4} />
          </mesh>
          <mesh position={[0, 2.3, 0]}>
            <sphereGeometry args={[0.17, 14, 12]} />
            <MainMaterial obj={obj} />
          </mesh>
          <mesh position={[0, 0.03, 0]}>
            <cylinderGeometry args={[0.22, 0.26, 0.06, 12]} />
            <FixedMaterial color="#232833" roughness={0.6} metalness={0.4} />
          </mesh>
        </group>
      );
    case "building":
      return (
        <group>
          <mesh castShadow={cast} receiveShadow={receive} position={[0, 1.5, 0]}>
            <boxGeometry args={[1.6, 3, 1.6]} />
            <MainMaterial obj={obj} />
          </mesh>
          <mesh position={[0, 3.06, 0]}>
            <boxGeometry args={[1.75, 0.12, 1.75]} />
            <FixedMaterial color="#14181f" roughness={0.7} />
          </mesh>
          {[0.7, 1.5, 2.3].map((y) =>
            [-0.45, 0, 0.45].map((x) => {
              // Deterministic lit/unlit variation so towers don't glow uniformly.
              const lit = Math.abs(Math.sin(x * 12.9 + y * 7.7)) > 0.35;
              return (
                <mesh key={`${x}-${y}`} position={[x, y, 0.81]}>
                  <planeGeometry args={[0.26, 0.42]} />
                  <meshStandardMaterial
                    color="#0e1420"
                    emissive={lit ? "#ffd9a0" : "#2a3648"}
                    emissiveIntensity={lit ? 0.9 : 0.25}
                    roughness={0.4}
                  />
                </mesh>
              );
            }),
          )}
          {[0.7, 1.5, 2.3].map((y) =>
            [-0.45, 0.45].map((z) => {
              const lit = Math.abs(Math.cos(z * 9.1 + y * 5.3)) > 0.4;
              return (
                <mesh key={`side-${z}-${y}`} position={[0.81, y, z]} rotation={[0, Math.PI / 2, 0]}>
                  <planeGeometry args={[0.26, 0.42]} />
                  <meshStandardMaterial
                    color="#0e1420"
                    emissive={lit ? "#bfe6ff" : "#2a3648"}
                    emissiveIntensity={lit ? 0.7 : 0.25}
                    roughness={0.4}
                  />
                </mesh>
              );
            }),
          )}
        </group>
      );
    case "platform":
      return (
        <mesh castShadow={cast} receiveShadow={receive} position={[0, 0.25, 0]}>
          <boxGeometry args={[2.4, 0.5, 2.4]} />
          <MainMaterial obj={obj} />
        </mesh>
      );
    case "island":
      return (
        <group>
          <mesh castShadow={cast} receiveShadow={receive} position={[0, 0.28, 0]}>
            <cylinderGeometry args={[1.5, 1.35, 0.55, 9]} />
            <MainMaterial obj={obj} />
          </mesh>
          <mesh castShadow={cast} position={[0, -0.85, 0]}>
            <coneGeometry args={[1.3, 1.9, 9]} />
            <FixedMaterial color="#4a3b31" roughness={0.95} />
          </mesh>
        </group>
      );
    case "crystal":
      return (
        <group>
          <mesh castShadow={cast} receiveShadow={receive} position={[0, 0.55, 0]} rotation={[0.12, 0.4, 0.08]}>
            <octahedronGeometry args={[0.55, 0]} />
            <MainMaterial obj={obj} />
          </mesh>
          <mesh position={[0.5, 0.3, 0.25]} rotation={[-0.15, 0.2, -0.3]}>
            <octahedronGeometry args={[0.3, 0]} />
            <MainMaterial obj={obj} />
          </mesh>
          <mesh position={[-0.42, 0.22, -0.2]} rotation={[0.25, -0.3, 0.35]}>
            <octahedronGeometry args={[0.2, 0]} />
            <MainMaterial obj={obj} />
          </mesh>
        </group>
      );
    case "pillar":
      return (
        <group>
          <mesh castShadow={cast} receiveShadow={receive} position={[0, 1.15, 0]}>
            <cylinderGeometry args={[0.26, 0.3, 2.3, 12]} />
            <MainMaterial obj={obj} />
          </mesh>
          <mesh castShadow={cast} position={[0, 0.09, 0]}>
            <boxGeometry args={[0.85, 0.18, 0.85]} />
            <MainMaterial obj={obj} />
          </mesh>
          <mesh castShadow={cast} position={[0, 2.39, 0]}>
            <boxGeometry args={[0.85, 0.18, 0.85]} />
            <MainMaterial obj={obj} />
          </mesh>
        </group>
      );
    case "arch":
      return (
        <group>
          {[-0.95, 0.95].map((x) => (
            <mesh key={x} castShadow={cast} receiveShadow={receive} position={[x, 1, 0]}>
              <boxGeometry args={[0.42, 2, 0.42]} />
              <MainMaterial obj={obj} />
            </mesh>
          ))}
          <mesh castShadow={cast} position={[0, 2.2, 0]}>
            <boxGeometry args={[2.35, 0.42, 0.5]} />
            <MainMaterial obj={obj} />
          </mesh>
        </group>
      );
    case "sculpture":
      return (
        <group>
          <mesh castShadow={cast} position={[0, 0.15, 0]}>
            <cylinderGeometry args={[0.55, 0.65, 0.3, 16]} />
            <FixedMaterial color="#232833" roughness={0.7} />
          </mesh>
          <mesh castShadow={cast} receiveShadow={receive} position={[0, 1.15, 0]} rotation={[0.4, 0.3, 0]}>
            <torusKnotGeometry args={[0.42, 0.15, 90, 12]} />
            <MainMaterial obj={obj} />
          </mesh>
        </group>
      );
    case "ring":
      return (
        <mesh castShadow={cast} receiveShadow={receive}>
          <torusGeometry args={[0.85, 0.09, 12, 40]} />
          <MainMaterial obj={obj} />
        </mesh>
      );
    default: // cube and fallback
      return (
        <mesh castShadow={cast} receiveShadow={receive}>
          <boxGeometry args={[1, 1, 1]} />
          <MainMaterial obj={obj} />
        </mesh>
      );
  }
}

export function SceneObjectNode({
  obj,
  onSelect,
  interactive,
}: {
  obj: SceneObjectDoc;
  onSelect?: (id: string) => void;
  interactive: boolean;
}) {
  const ref = useRef<THREE.Group>(null!);

  useEffect(() => {
    objectRefs.set(obj.id, ref.current);
    notifyNodes();
    return () => {
      if (objectRefs.get(obj.id) === ref.current) objectRefs.delete(obj.id);
      notifyNodes();
    };
  }, [obj.id]);

  if (!obj.visible) return null;

  return (
    <group
      ref={ref}
      position={obj.position}
      rotation={obj.rotation}
      scale={obj.scale}
      onClick={
        interactive && onSelect
          ? (e) => {
              e.stopPropagation();
              onSelect(obj.id);
            }
          : undefined
      }
    >
      <Geometry obj={obj} />
    </group>
  );
}

/** Selection bounding-box helper, updated every frame for the selected node. */
export function SelectionBox({ targetId }: { targetId: string | null }) {
  const scene = useThree((s) => s.scene);
  const helperRef = useRef<THREE.BoxHelper | null>(null);

  useEffect(() => {
    if (!targetId) return;
    const node = objectRefs.get(targetId);
    if (!node) return;
    const helper = new THREE.BoxHelper(node, new THREE.Color("#9275ff"));
    helperRef.current = helper;
    scene.add(helper);
    return () => {
      scene.remove(helper);
      helper.geometry.dispose();
      (helper.material as THREE.Material).dispose();
      helperRef.current = null;
    };
  }, [targetId, scene]);

  useFrame(() => {
    helperRef.current?.update();
  });

  return null;
}
