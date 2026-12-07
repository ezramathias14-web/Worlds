// Client-side scene model: types come from the server schema (type-only
// import), plus the object catalog, material presets, and environment presets
// the editor works with. Everything here is JSON-safe scene data.

import type {
EnvironmentDoc,
MaterialDoc,
SceneDoc,
SceneObjectDoc,
} from "../../../server/src/sceneSchema";

export type { EnvironmentDoc, MaterialDoc, SceneDoc, SceneObjectDoc };
export type Vec3 = [number, number, number];

export function uid(): string {
  return Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4);
}

export const DEFAULT_MATERIAL: MaterialDoc = {
  color: "#8f9bb3",
  roughness: 0.7,
  metalness: 0.05,
  opacity: 1,
  transparent: false,
  wireframe: false,
  emissive: "#000000",
  emissiveIntensity: 0,
};

export const DEFAULT_ENVIRONMENT: EnvironmentDoc = {
  background: "#0a0a0b",
  groundColor: "#171c26",
  groundSize: 120,
  showGround: true,
  ambientIntensity: 0.55,
  directionalIntensity: 1.6,
  directionalPosition: [12, 18, 8],
  fogColor: "#0a0a0b",
  fogNear: 40,
  fogFar: 160,
  exposure: 1,
  shadows: true,
};

export function blankScene(): SceneDoc {
  return {
    version: 1,
    camera: { position: [14, 10, 14], target: [0, 1, 0] },
    environment: { ...DEFAULT_ENVIRONMENT },
    objects: [],
  };
}

export function makeObject(
  type: string,
  name: string,
  patch: Partial<SceneObjectDoc> = {},
): SceneObjectDoc {
  return {
    id: uid(),
    type,
    name,
    position: [0, 0, 0],
    rotation: [0, 0, 0],
    scale: [1, 1, 1],
    material: { ...DEFAULT_MATERIAL },
    visible: true,
    castShadow: true,
    receiveShadow: true,
    ...patch,
  };
}

// ---------------------------------------------------------------------------
// Object catalog: every entry renders as real procedural Three.js geometry.
// `y` is the resting height so new objects land on the ground plane.
// ---------------------------------------------------------------------------

export interface CatalogEntry {
  type: string;
  label: string;
  category: "Primitives" | "Environment" | "Decorative";
  y: number;
  material: Partial<MaterialDoc>;
  scale?: Vec3;
}

export const CATALOG: CatalogEntry[] = [
  { type: "cube", label: "Cube", category: "Primitives", y: 0.5, material: { color: "#9aa7c2" } },
  { type: "sphere", label: "Sphere", category: "Primitives", y: 0.5, material: { color: "#9aa7c2" } },
  { type: "cylinder", label: "Cylinder", category: "Primitives", y: 0.5, material: { color: "#9aa7c2" } },
  { type: "plane", label: "Plane", category: "Primitives", y: 0.02, material: { color: "#7d879c" } },
  { type: "cone", label: "Cone", category: "Primitives", y: 0.5, material: { color: "#9aa7c2" } },
  { type: "torus", label: "Torus", category: "Primitives", y: 0.58, material: { color: "#9aa7c2" } },
  { type: "capsule", label: "Capsule", category: "Primitives", y: 0.52, material: { color: "#9aa7c2" } },
  { type: "tree", label: "Tree", category: "Environment", y: 0, material: { color: "#3f7d4e" } },
  { type: "pine", label: "Pine Tree", category: "Environment", y: 0, material: { color: "#2e5d43" } },
  { type: "rock", label: "Rock", category: "Environment", y: 0.3, material: { color: "#6e7686", roughness: 0.95 } },
  { type: "grass", label: "Grass Tuft", category: "Environment", y: 0, material: { color: "#4c9455" } },
  { type: "mountain", label: "Mountain", category: "Environment", y: 0, material: { color: "#5b6474", roughness: 0.9 } },
  { type: "cloud", label: "Cloud", category: "Environment", y: 6, material: { color: "#dfe6f2", roughness: 1 } },
  { type: "lamp", label: "Lamp", category: "Environment", y: 0, material: { color: "#2c3242", emissive: "#ffd9a0", emissiveIntensity: 1.6 } },
  { type: "building", label: "Building", category: "Environment", y: 0, material: { color: "#39415a", roughness: 0.5 } },
  { type: "platform", label: "Platform", category: "Environment", y: 0.25, material: { color: "#4a5468" } },
  { type: "island", label: "Floating Island", category: "Decorative", y: 2.5, material: { color: "#54624a" } },
  { type: "crystal", label: "Crystal", category: "Decorative", y: 0.8, material: { color: "#64d9ff", roughness: 0.15, metalness: 0.1, emissive: "#1d5f7a", emissiveIntensity: 0.7 } },
  { type: "pillar", label: "Pillar", category: "Decorative", y: 0, material: { color: "#8b93a5" } },
  { type: "arch", label: "Arch", category: "Decorative", y: 0, material: { color: "#7c8698" } },
  { type: "sculpture", label: "Sculpture", category: "Decorative", y: 0, material: { color: "#b08d57", metalness: 0.85, roughness: 0.3 } },
  { type: "ring", label: "Halo Ring", category: "Decorative", y: 2, material: { color: "#9275ff", emissive: "#9275ff", emissiveIntensity: 0.9, roughness: 0.3 } },
];

export function catalogEntry(type: string): CatalogEntry {
  return CATALOG.find((c) => c.type === type) ?? CATALOG[0]!;
}

// ---------------------------------------------------------------------------
// Material presets
// ---------------------------------------------------------------------------

export interface MaterialPreset {
  name: string;
  patch: Partial<MaterialDoc>;
}

export const MATERIAL_PRESETS: MaterialPreset[] = [
  { name: "Matte", patch: { roughness: 0.95, metalness: 0, opacity: 1, transparent: false, emissiveIntensity: 0 } },
  { name: "Glossy", patch: { roughness: 0.15, metalness: 0.1, opacity: 1, transparent: false, emissiveIntensity: 0 } },
  { name: "Metallic", patch: { roughness: 0.3, metalness: 0.9, opacity: 1, transparent: false, emissiveIntensity: 0 } },
  { name: "Glass-like", patch: { roughness: 0.08, metalness: 0, opacity: 0.35, transparent: true, emissiveIntensity: 0 } },
  { name: "Emissive", patch: { roughness: 0.5, metalness: 0, opacity: 1, transparent: false, emissiveIntensity: 1.8 } },
];

// ---------------------------------------------------------------------------
// Environment presets
// ---------------------------------------------------------------------------

export interface EnvPreset {
  name: string;
  env: EnvironmentDoc;
}

export const ENV_PRESETS: EnvPreset[] = [
  {
    name: "Sunrise",
    env: { background: "#2b3247", groundColor: "#232838", groundSize: 120, showGround: true, ambientIntensity: 0.6, directionalIntensity: 1.9, directionalPosition: [-14, 8, 6], fogColor: "#3a4258", fogNear: 45, fogFar: 170, exposure: 1.05, shadows: true },
  },
  {
    name: "Sunset",
    env: { background: "#241a2e", groundColor: "#1d1626", groundSize: 120, showGround: true, ambientIntensity: 0.45, directionalIntensity: 1.7, directionalPosition: [-16, 5, -4], fogColor: "#33233d", fogNear: 40, fogFar: 150, exposure: 1.1, shadows: true },
  },
  {
    name: "Midnight",
    env: { background: "#05070d", groundColor: "#0a0e18", groundSize: 120, showGround: true, ambientIntensity: 0.25, directionalIntensity: 0.7, directionalPosition: [8, 20, -6], fogColor: "#05070d", fogNear: 35, fogFar: 130, exposure: 0.95, shadows: true },
  },
  {
    name: "Neon",
    env: { background: "#0a0618", groundColor: "#0d0a1f", groundSize: 120, showGround: true, ambientIntensity: 0.5, directionalIntensity: 1.2, directionalPosition: [10, 16, 10], fogColor: "#120a2a", fogNear: 30, fogFar: 120, exposure: 1.15, shadows: true },
  },
  {
    name: "Overcast",
    env: { background: "#39404d", groundColor: "#2c313b", groundSize: 120, showGround: true, ambientIntensity: 0.95, directionalIntensity: 0.8, directionalPosition: [6, 18, 4], fogColor: "#39404d", fogNear: 30, fogFar: 110, exposure: 1, shadows: false },
  },
  {
    name: "Dreamlike",
    env: { background: "#1d1830", groundColor: "#171327", groundSize: 120, showGround: true, ambientIntensity: 0.7, directionalIntensity: 1.3, directionalPosition: [10, 14, -8], fogColor: "#241d3d", fogNear: 25, fogFar: 100, exposure: 1.1, shadows: true },
  },
];
