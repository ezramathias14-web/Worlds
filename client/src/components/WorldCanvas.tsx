// Shared scene rendering: environment, lighting, ground, and objects.
// Used by the editor viewport, the read-only world viewer, explore mode,
// and the landing-page hero — one renderer for every surface.

import { useEffect } from "react";
import { useThree } from "@react-three/fiber";
import type { SceneDoc } from "../lib/scene";
import { SceneObjectNode } from "./SceneObjects";

export function SceneContents({
  scene,
  interactive = false,
  onSelect,
}: {
  scene: SceneDoc;
  interactive?: boolean;
  onSelect?: (id: string) => void;
}) {
  const env = scene.environment;
  const gl = useThree((s) => s.gl);

  useEffect(() => {
    gl.toneMappingExposure = env.exposure;
  }, [env.exposure, gl]);

  return (
    <>
      <color attach="background" args={[env.background]} />
      <fog attach="fog" args={[env.fogColor, env.fogNear, env.fogFar]} />
      <ambientLight intensity={env.ambientIntensity} />
      {/* Hemisphere bounce: sky/ground tint so materials read with depth
          instead of flat ambient wash. */}
      <hemisphereLight
        args={[env.background, env.groundColor, env.ambientIntensity * 0.9]}
      />
      <directionalLight
        position={env.directionalPosition}
        intensity={env.directionalIntensity}
        castShadow={env.shadows}
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-45}
        shadow-camera-right={45}
        shadow-camera-top={45}
        shadow-camera-bottom={-45}
        shadow-camera-far={120}
        shadow-bias={-0.0003}
        shadow-normalBias={0.03}
      />
      {/* Low warm fill from the opposite side so shadow faces keep detail. */}
      <directionalLight
        position={[-env.directionalPosition[0], env.directionalPosition[1] * 0.4, -env.directionalPosition[2]]}
        intensity={env.directionalIntensity * 0.22}
        color="#ffd9b0"
      />
      {env.showGround && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]} receiveShadow>
          <planeGeometry args={[env.groundSize, env.groundSize]} />
          <meshStandardMaterial color={env.groundColor} roughness={1} metalness={0} />
        </mesh>
      )}
      {scene.objects.map((obj) => (
        <SceneObjectNode key={obj.id} obj={obj} interactive={interactive} onSelect={onSelect} />
      ))}
    </>
  );
}
