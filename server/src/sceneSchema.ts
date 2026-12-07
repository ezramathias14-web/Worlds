// Versioned scene document schema — the single source of truth for what a
// saved world looks like. The editor serializes to this shape, the server
// validates it with Zod before writing, and the renderer rebuilds the Three.js
// scene from it. Only JSON-safe data lives here: no runtime Three objects.

import { z } from "@hatch/space-sdk";

export const SCENE_VERSION = 1;
export const MAX_OBJECTS = 300;

const vec3 = z.tuple([z.number().finite(), z.number().finite(), z.number().finite()]);

export const materialSchema = z.object({
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  roughness: z.number().min(0).max(1),
  metalness: z.number().min(0).max(1),
  opacity: z.number().min(0).max(1),
  transparent: z.boolean(),
  wireframe: z.boolean(),
  emissive: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  emissiveIntensity: z.number().min(0).max(4),
});

export const sceneObjectSchema = z.object({
  id: z.string().min(1).max(64),
  type: z.string().min(1).max(40),
  name: z.string().min(1).max(80),
  position: vec3,
  rotation: vec3,
  scale: vec3,
  material: materialSchema,
  visible: z.boolean(),
  castShadow: z.boolean(),
  receiveShadow: z.boolean(),
});

export const environmentSchema = z.object({
  background: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  groundColor: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  groundSize: z.number().min(10).max(400),
  showGround: z.boolean(),
  ambientIntensity: z.number().min(0).max(3),
  directionalIntensity: z.number().min(0).max(5),
  directionalPosition: vec3,
  fogColor: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  fogNear: z.number().min(0).max(500),
  fogFar: z.number().min(1).max(1000),
  exposure: z.number().min(0.2).max(2.5),
  shadows: z.boolean(),
});

export const cameraSchema = z.object({
  position: vec3,
  target: vec3,
});

export const sceneDocSchema = z.object({
  version: z.literal(SCENE_VERSION),
  camera: cameraSchema,
  environment: environmentSchema,
  objects: z.array(sceneObjectSchema).max(MAX_OBJECTS),
});

export type MaterialDoc = z.infer<typeof materialSchema>;
export type SceneObjectDoc = z.infer<typeof sceneObjectSchema>;
export type EnvironmentDoc = z.infer<typeof environmentSchema>;
export type CameraDoc = z.infer<typeof cameraSchema>;
export type SceneDoc = z.infer<typeof sceneDocSchema>;
