// Shared chrome: top navigation, world cards, and a lightweight read-only
// 3D preview used for template cards and the landing hero.

import { Suspense } from "react";
import { Canvas } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import { Compass, Eye, Heart, LayoutGrid, User } from "lucide-react";
import type { SceneDoc } from "../lib/scene";
import { SceneContents } from "./WorldCanvas";

export type View =
  | { name: "landing" }
  | { name: "dashboard" }
  | { name: "templates" }
  | { name: "editor"; projectId: string }
  | { name: "explore"; projectId: string; returnTo: View }
  | { name: "gallery" }
  | { name: "world"; slug: string }
  | { name: "settings" };

export function TopNav({
  view,
  go,
  minimal = false,
}: {
  view: View;
  go: (v: View) => void;
  minimal?: boolean;
}) {
  if (minimal) return null;
  const linkCls = (active: boolean) =>
    `flex items-center gap-1.5 px-2.5 py-1.5 font-mono text-[11px] tracking-[0.14em] uppercase transition-colors ${
      active ? "text-white" : "text-[#9b9ba1] hover:text-white"
    }`;
  return (
    <header className="sticky top-0 z-40 border-b border-[#26262b] bg-[#0a0a0b]/95 backdrop-blur">
      <div className="mx-auto flex h-13 max-w-7xl items-center gap-2 px-4 sm:px-6">
        <button
          onClick={() => go({ name: "landing" })}
          className="mr-3 text-[21px] text-white"
          style={{ fontFamily: "'Instrument Serif', serif", letterSpacing: "0.04em" }}
        >
          WORLDS<span className="text-[#9275ff]">.</span>
        </button>
        <nav className="flex items-center gap-1" aria-label="Main">
          <button onClick={() => go({ name: "dashboard" })} className={linkCls(view.name === "dashboard")}>
            <LayoutGrid size={14} /> <span className="hidden sm:inline">Studio</span>
          </button>
          <button onClick={() => go({ name: "gallery" })} className={linkCls(view.name === "gallery" || view.name === "world")}>
            <Compass size={14} /> <span className="hidden sm:inline">Gallery</span>
          </button>
        </nav>
        <div className="ml-auto flex items-center gap-1">
          <button
            onClick={() => go({ name: "templates" })}
            className="mr-1 bg-[#f2f1ec] px-3.5 py-1.5 text-[13px] font-semibold text-[#0a0a0b] transition-colors hover:bg-white"
          >
            Create World
          </button>
          <button onClick={() => go({ name: "settings" })} aria-label="Profile and settings" className={linkCls(view.name === "settings")}>
            <User size={16} />
          </button>
        </div>
      </div>
    </header>
  );
}

export interface WorldCardData {
  id: string;
  title: string;
  description: string;
  thumbnail: string | null;
  updatedAt: string;
  publishedAt: string | null;
  objectCount: number;
  visibility: "private" | "public";
  publishedSlug: string | null;
  likeCount?: number;
  viewCount?: number;
}

export function formatDate(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
}

export function WorldThumb({ data, label }: { data: WorldCardData; label?: string }) {
  if (data.thumbnail) {
    return <img src={data.thumbnail} alt={label ?? data.title} className="h-full w-full object-cover" />;
  }
  return (
    <div className="flex h-full w-full items-center justify-center bg-[#121214]">
      <span
        className="px-4 text-center text-[19px] text-[#43434c] italic"
        style={{ fontFamily: "'Instrument Serif', serif" }}
      >
        {label ?? data.title}
      </span>
    </div>
  );
}

export function WorldMeta({ data }: { data: WorldCardData }) {
  return (
    <div className="flex items-center gap-3 font-mono text-[10px] tracking-[0.08em] text-[#9b9ba1] uppercase">
      <span>{data.objectCount} objects</span>
      {typeof data.viewCount === "number" && (
        <span className="flex items-center gap-1">
          <Eye size={11} /> {data.viewCount}
        </span>
      )}
      {typeof data.likeCount === "number" && (
        <span className="flex items-center gap-1">
          <Heart size={11} /> {data.likeCount}
        </span>
      )}
      <span>{data.visibility === "public" ? "Public" : "Private"}</span>
    </div>
  );
}

/** Small auto-orbiting read-only preview of a scene (templates, hero). */
export function ScenePreview({
  scene,
  autoRotate = true,
  interactive = false,
  className = "",
}: {
  scene: SceneDoc;
  autoRotate?: boolean;
  interactive?: boolean;
  className?: string;
}) {
  return (
    <div className={className} style={{ position: "relative" }}>
      <Canvas
        shadows={scene.environment.shadows ? "soft" : false}
        dpr={[1, 1.5]}
        camera={{ position: scene.camera.position, fov: 50, near: 0.1, far: 800 }}
        gl={{ antialias: true }}
      >
        <Suspense fallback={null}>
          <SceneContents scene={scene} />
          <OrbitControls
            makeDefault
            enablePan={false}
            enableZoom={interactive}
            enableRotate={interactive}
            autoRotate={autoRotate}
            autoRotateSpeed={0.7}
            target={scene.camera.target}
          />
        </Suspense>
      </Canvas>
    </div>
  );
}
