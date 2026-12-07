// Editor side panels: object library, scene hierarchy (left), and the
// inspector with transform, material, and environment editors (right).
// Every control writes straight into the editor store, so the 3D viewport
// updates in the same render.

import { useState, type ReactNode } from "react";
import {
Box,
Copy,
Eye,
EyeOff,
Layers,
Plus,
Search,
Trash2,
} from "lucide-react";
import { CATALOG } from "../lib/ops";
import { addObject, deleteObject, duplicateObject, renameObject, toggleObjectVisible } from "../lib/ops";
import {
ENV_PRESETS,
MATERIAL_PRESETS,
type EnvironmentDoc,
type MaterialDoc,
type SceneObjectDoc,
type Vec3,
} from "../lib/scene";
import { useEditorStore } from "../lib/store";

// ---------------------------------------------------------------------------
// Small controls
// ---------------------------------------------------------------------------

function Section({ title, children, right }: { title: string; children: ReactNode; right?: ReactNode }) {
  return (
    <section className="border-b border-[#26262b] px-3.5 py-3">
      <div className="mb-2.5 flex items-center justify-between">
        <h3 className="font-mono text-[10px] font-medium tracking-[0.18em] text-[#9b9ba1] uppercase">{title}</h3>
        {right}
      </div>
      {children}
    </section>
  );
}

function NumField({
  label,
  value,
  onChange,
  step = 0.1,
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
  step?: number;
}) {
  return (
    <label className="flex items-center gap-1.5">
      <span className="w-3 font-mono text-[10px] text-[#9b9ba1]">{label}</span>
      <input
        type="number"
        step={step}
        value={Number.isFinite(value) ? Math.round(value * 1000) / 1000 : 0}
        onChange={(e) => {
          const v = parseFloat(e.target.value);
          if (Number.isFinite(v)) onChange(v);
        }}
        aria-label={label}
        className="w-full min-w-0 rounded border border-[#26262b] bg-[#0a0a0b] px-1.5 py-1 font-mono text-[11px] text-[#f2f1ec] outline-none focus:border-[#9275ff]"
      />
    </label>
  );
}

function Vec3Fields({
  label,
  value,
  onChange,
  step = 0.1,
}: {
  label: string;
  value: Vec3;
  onChange: (v: Vec3) => void;
  step?: number;
}) {
  return (
    <div>
      <div className="mb-1 font-mono text-[10px] text-[#9b9ba1]">{label}</div>
      <div className="grid grid-cols-3 gap-1.5">
        <NumField label="X" value={value[0]} step={step} onChange={(v) => onChange([v, value[1], value[2]])} />
        <NumField label="Y" value={value[1]} step={step} onChange={(v) => onChange([value[0], v, value[2]])} />
        <NumField label="Z" value={value[2]} step={step} onChange={(v) => onChange([value[0], value[1], v])} />
      </div>
    </div>
  );
}

function SliderField({
  label,
  value,
  min,
  max,
  step = 0.01,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (v: number) => void;
}) {
  const beginDrag = useEditorStore((s) => s.beginDrag);
  const endDrag = useEditorStore((s) => s.endDrag);
  return (
    <div className="flex items-center gap-2">
      <span className="w-24 shrink-0 text-[11px] text-[#bababf]">{label}</span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        aria-label={label}
        onPointerDown={beginDrag}
        onPointerUp={endDrag}
        onFocus={beginDrag}
        onBlur={endDrag}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        className="h-1 flex-1 accent-[#9275ff]"
      />
      <span className="w-9 text-right font-mono text-[10px] text-[#9b9ba1]">{value.toFixed(2)}</span>
    </div>
  );
}

function ColorField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
}) {
  const beginDrag = useEditorStore((s) => s.beginDrag);
  const endDrag = useEditorStore((s) => s.endDrag);
  return (
    <div className="flex items-center gap-2">
      <span className="w-24 shrink-0 text-[11px] text-[#bababf]">{label}</span>
      <input
        type="color"
        value={value}
        aria-label={label}
        onFocus={beginDrag}
        onBlur={endDrag}
        onChange={(e) => onChange(e.target.value)}
        className="h-6 w-9 shrink-0 cursor-pointer rounded border border-[#26262b] bg-transparent p-0"
      />
      <input
        type="text"
        value={value}
        aria-label={`${label} hex`}
        onChange={(e) => {
          const v = e.target.value;
          if (/^#[0-9a-fA-F]{6}$/.test(v)) onChange(v);
        }}
        className="w-full min-w-0 rounded border border-[#26262b] bg-[#0a0a0b] px-1.5 py-1 font-mono text-[11px] text-[#f2f1ec] outline-none focus:border-[#9275ff]"
      />
    </div>
  );
}

function ToggleRow({
  label,
  value,
  onChange,
}: {
  label: string;
  value: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <label className="flex min-h-8 cursor-pointer items-center justify-between text-[11px] text-[#bababf]">
      <span>{label}</span>
      <input
        type="checkbox"
        checked={value}
        onChange={(e) => onChange(e.target.checked)}
        className="h-3.5 w-3.5 accent-[#9275ff]"
      />
    </label>
  );
}

const RAD2DEG = 180 / Math.PI;
const DEG2RAD = Math.PI / 180;

// ---------------------------------------------------------------------------
// Left panel: library + hierarchy
// ---------------------------------------------------------------------------

export function LibraryPanel() {
  const [query, setQuery] = useState("");
  const categories = ["Primitives", "Environment", "Decorative"] as const;
  const q = query.trim().toLowerCase();
  return (
    <Section title="Object Library">
      <label className="mb-2.5 flex items-center gap-2 rounded border border-[#26262b] bg-[#0a0a0b] px-2">
        <Search size={13} className="shrink-0 text-[#9b9ba1]" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search objects…"
          aria-label="Search object library"
          className="w-full bg-transparent py-1.5 text-[12px] text-[#f2f1ec] outline-none placeholder:text-[#6b6b73]"
        />
      </label>
      <div className="space-y-3">
        {categories.map((cat) => {
          const items = CATALOG.filter(
            (c) => c.category === cat && (!q || c.label.toLowerCase().includes(q)),
          );
          if (items.length === 0) return null;
          return (
            <div key={cat}>
              <div className="mb-1.5 font-mono text-[10px] tracking-[0.14em] text-[#6b6b73] uppercase">{cat}</div>
              <div className="grid grid-cols-2 gap-1.5">
                {items.map((entry) => (
                  <button
                    key={entry.type}
                    onClick={() => addObject(entry.type)}
                    className="flex items-center gap-1.5 rounded border border-[#26262b] bg-[#1b1b1f] px-2 py-1.5 text-left text-[11px] text-[#e4e4e7] transition-colors hover:border-[#6b6b73] hover:text-white"
                  >
                    <Plus size={12} className="shrink-0 text-[#9275ff]" />
                    <span className="truncate">{entry.label}</span>
                  </button>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </Section>
  );
}

export function HierarchyPanel() {
  const objects = useEditorStore((s) => s.scene.objects);
  const selectedId = useEditorStore((s) => s.selectedId);
  const select = useEditorStore((s) => s.select);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftName, setDraftName] = useState("");

  return (
    <Section
      title="Scene Hierarchy"
      right={<span className="font-mono text-[10px] text-[#6b6b73]">{objects.length} objects</span>}
    >
      {objects.length === 0 ? (
        <p className="py-2 text-[11px] leading-relaxed text-[#9b9ba1]">
          No objects yet. Add something from the library above and it will appear here.
        </p>
      ) : (
        <ul className="space-y-0.5">
          {objects.map((obj) => {
            const active = obj.id === selectedId;
            return (
              <li
                key={obj.id}
                className={`group flex items-center gap-1 rounded px-1.5 py-1 ${
                  active ? "bg-[#9275ff]/15 text-white" : "text-[#c3cad9] hover:bg-[#1b1b1f]"
                }`}
              >
                <Box size={12} className={active ? "text-[#9275ff]" : "text-[#6b6b73]"} />
                {editingId === obj.id ? (
                  <input
                    autoFocus
                    value={draftName}
                    aria-label="Rename object"
                    onChange={(e) => setDraftName(e.target.value)}
                    onBlur={() => {
                      if (draftName.trim()) renameObject(obj.id, draftName.trim());
                      setEditingId(null);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") (e.target as HTMLInputElement).blur();
                      if (e.key === "Escape") setEditingId(null);
                    }}
                    className="w-full min-w-0 rounded border border-[#9275ff] bg-[#0a0a0b] px-1 py-0.5 text-[11px] text-white outline-none"
                  />
                ) : (
                  <button
                    onClick={() => select(obj.id)}
                    onDoubleClick={() => {
                      setEditingId(obj.id);
                      setDraftName(obj.name);
                    }}
                    className="min-w-0 flex-1 truncate text-left text-[11px]"
                    title="Click to select, double-click to rename"
                  >
                    {obj.name}
                    <span className="ml-1.5 font-mono text-[9px] text-[#6b6b73]">{obj.type}</span>
                  </button>
                )}
                <button
                  onClick={() => toggleObjectVisible(obj.id)}
                  aria-label={obj.visible ? `Hide ${obj.name}` : `Show ${obj.name}`}
                  className="rounded p-1 text-[#9b9ba1] hover:text-white"
                >
                  {obj.visible ? <Eye size={13} /> : <EyeOff size={13} />}
                </button>
                <button
                  onClick={() => duplicateObject(obj.id)}
                  aria-label={`Duplicate ${obj.name}`}
                  className="rounded p-1 text-[#9b9ba1] hover:text-white"
                >
                  <Copy size={13} />
                </button>
                <button
                  onClick={() => deleteObject(obj.id)}
                  aria-label={`Delete ${obj.name}`}
                  className="rounded p-1 text-[#9b9ba1] hover:text-[#ff8f8f]"
                >
                  <Trash2 size={13} />
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </Section>
  );
}

// ---------------------------------------------------------------------------
// Right panel: inspector
// ---------------------------------------------------------------------------

function TransformSection({ obj }: { obj: SceneObjectDoc }) {
  const patchObject = useEditorStore((s) => s.patchObject);
  const rotationDeg: Vec3 = [
    obj.rotation[0] * RAD2DEG,
    obj.rotation[1] * RAD2DEG,
    obj.rotation[2] * RAD2DEG,
  ];
  return (
    <Section title="Transform">
      <div className="space-y-2.5">
        <Vec3Fields label="Position" value={obj.position} onChange={(v) => patchObject(obj.id, { position: v })} />
        <Vec3Fields
          label="Rotation (degrees)"
          value={rotationDeg}
          step={1}
          onChange={(v) =>
            patchObject(obj.id, { rotation: [v[0] * DEG2RAD, v[1] * DEG2RAD, v[2] * DEG2RAD] })
          }
        />
        <Vec3Fields label="Scale" value={obj.scale} step={0.05} onChange={(v) => patchObject(obj.id, { scale: v })} />
        <div className="flex gap-1.5 pt-0.5">
          <button
            onClick={() =>
              patchObject(obj.id, {
                position: [obj.position[0], 0, obj.position[2]],
                rotation: [0, 0, 0],
                scale: [1, 1, 1],
              })
            }
            className="flex-1 rounded border border-[#26262b] bg-[#1b1b1f] px-2 py-1.5 text-[11px] text-[#e4e4e7] hover:border-[#9275ff]"
          >
            Reset transform
          </button>
          <button
            onClick={() => duplicateObject(obj.id)}
            className="flex-1 rounded border border-[#26262b] bg-[#1b1b1f] px-2 py-1.5 text-[11px] text-[#e4e4e7] hover:border-[#9275ff]"
          >
            Duplicate
          </button>
          <button
            onClick={() => deleteObject(obj.id)}
            className="flex-1 rounded border border-[#26262b] bg-[#1b1b1f] px-2 py-1.5 text-[11px] text-[#ff9d9d] hover:border-[#ff8f8f]"
          >
            Delete
          </button>
        </div>
      </div>
    </Section>
  );
}

function MaterialSection({ obj }: { obj: SceneObjectDoc }) {
  const patchObject = useEditorStore((s) => s.patchObject);
  const m = obj.material;
  // Sliders and color inputs stream live updates (coalesced into one undo
  // step by the drag begin/end hooks); discrete actions commit immediately.
  const setMat = (patch: Partial<MaterialDoc>, commitChange = false) =>
    patchObject(obj.id, { material: { ...m, ...patch } }, commitChange);

  return (
    <Section title="Material">
      <div className="space-y-2">
        <ColorField label="Base color" value={m.color} onChange={(v) => setMat({ color: v })} />
        <SliderField label="Roughness" value={m.roughness} min={0} max={1} onChange={(v) => setMat({ roughness: v })} />
        <SliderField label="Metalness" value={m.metalness} min={0} max={1} onChange={(v) => setMat({ metalness: v })} />
        <SliderField label="Opacity" value={m.opacity} min={0} max={1} onChange={(v) => setMat({ opacity: v, transparent: v < 1 ? true : m.transparent })} />
        <ColorField
          label="Emissive"
          value={m.emissive}
          onChange={(v) => setMat({ emissive: v, emissiveIntensity: m.emissiveIntensity === 0 ? 1 : m.emissiveIntensity })}
        />
        <SliderField label="Emissive power" value={m.emissiveIntensity} min={0} max={4} step={0.05} onChange={(v) => setMat({ emissiveIntensity: v })} />
        <div className="grid grid-cols-2 gap-x-3">
          <ToggleRow label="Transparent" value={m.transparent} onChange={(v) => setMat({ transparent: v }, true)} />
          <ToggleRow label="Wireframe" value={m.wireframe} onChange={(v) => setMat({ wireframe: v }, true)} />
          <ToggleRow label="Cast shadow" value={obj.castShadow} onChange={(v) => patchObject(obj.id, { castShadow: v })} />
          <ToggleRow label="Receive shadow" value={obj.receiveShadow} onChange={(v) => patchObject(obj.id, { receiveShadow: v })} />
        </div>
        <div>
          <div className="mb-1.5 font-mono text-[10px] text-[#9b9ba1]">Presets</div>
          <div className="flex flex-wrap gap-1.5">
            {MATERIAL_PRESETS.map((preset) => (
              <button
                key={preset.name}
                onClick={() =>
                  setMat(
                    {
                      ...preset.patch,
                      ...(preset.name === "Emissive"
                        ? { emissive: m.color === "#000000" ? "#9275ff" : m.color }
                        : {}),
                    },
                    true,
                  )
                }
                className="rounded border border-[#26262b] bg-[#1b1b1f] px-2 py-1 text-[11px] text-[#e4e4e7] hover:border-[#9275ff]"
              >
                {preset.name}
              </button>
            ))}
            <button
              onClick={() =>
                setMat(
                  {
                    color: "#8f9bb3",
                    roughness: 0.7,
                    metalness: 0.05,
                    opacity: 1,
                    transparent: false,
                    wireframe: false,
                    emissive: "#000000",
                    emissiveIntensity: 0,
                  },
                  true,
                )
              }
              className="rounded border border-[#26262b] bg-[#1b1b1f] px-2 py-1 text-[11px] text-[#9b9ba1] hover:text-white"
            >
              Reset material
            </button>
          </div>
        </div>
      </div>
    </Section>
  );
}

export function InspectorPanel() {
  const selectedId = useEditorStore((s) => s.selectedId);
  const obj = useEditorStore((s) => s.scene.objects.find((o) => o.id === s.selectedId) ?? null);
  const patchObject = useEditorStore((s) => s.patchObject);

  if (!obj || !selectedId) {
    return (
      <div className="px-3.5 py-6 text-center">
        <Layers size={20} className="mx-auto mb-2 text-[#43434c]" />
        <p className="text-[12px] leading-relaxed text-[#9b9ba1]">
          Nothing selected.
          <br />
          Click an object in the viewport or hierarchy to edit its transform and material.
        </p>
      </div>
    );
  }

  return (
    <>
      <Section title="Object">
        <input
          value={obj.name}
          aria-label="Object name"
          onChange={(e) => patchObject(obj.id, { name: e.target.value })}
          className="w-full rounded border border-[#26262b] bg-[#0a0a0b] px-2 py-1.5 text-[13px] font-medium text-white outline-none focus:border-[#9275ff]"
        />
        <div className="mt-1.5 flex items-center justify-between font-mono text-[10px] text-[#6b6b73]">
          <span>type: {obj.type}</span>
          <span>id: {obj.id.slice(0, 8)}</span>
        </div>
        <ToggleRow label="Visible" value={obj.visible} onChange={(v) => patchObject(obj.id, { visible: v })} />
      </Section>
      <TransformSection obj={obj} />
      <MaterialSection obj={obj} />
    </>
  );
}

export function EnvironmentPanel() {
  const env = useEditorStore((s) => s.scene.environment);
  const commit = useEditorStore((s) => s.commit);
  const applyLive = useEditorStore((s) => s.applyLive);
  const scene = useEditorStore((s) => s.scene);
  const setEnv = (patch: Partial<EnvironmentDoc>) =>
    commit({ ...scene, environment: { ...env, ...patch } });
  const setEnvLive = (patch: Partial<EnvironmentDoc>) =>
    applyLive({ ...scene, environment: { ...env, ...patch } });

  return (
    <Section title="Environment">
      <div className="space-y-2">
        <div>
          <div className="mb-1.5 font-mono text-[10px] text-[#9b9ba1]">Presets</div>
          <div className="flex flex-wrap gap-1.5">
            {ENV_PRESETS.map((preset) => (
              <button
                key={preset.name}
                onClick={() => setEnv({ ...preset.env })}
                className="rounded border border-[#26262b] bg-[#1b1b1f] px-2 py-1 text-[11px] text-[#e4e4e7] hover:border-[#64d9ff]"
              >
                {preset.name}
              </button>
            ))}
          </div>
        </div>
        <ColorField label="Sky / background" value={env.background} onChange={(v) => setEnvLive({ background: v })} />
        <ColorField label="Ground color" value={env.groundColor} onChange={(v) => setEnvLive({ groundColor: v })} />
        <ColorField label="Fog color" value={env.fogColor} onChange={(v) => setEnvLive({ fogColor: v })} />
        <SliderField label="Ambient light" value={env.ambientIntensity} min={0} max={3} onChange={(v) => setEnvLive({ ambientIntensity: v })} />
        <SliderField label="Sun light" value={env.directionalIntensity} min={0} max={5} onChange={(v) => setEnvLive({ directionalIntensity: v })} />
        <SliderField label="Exposure" value={env.exposure} min={0.2} max={2.5} onChange={(v) => setEnvLive({ exposure: v })} />
        <SliderField label="Fog near" value={env.fogNear} min={0} max={200} step={1} onChange={(v) => setEnvLive({ fogNear: v })} />
        <SliderField label="Fog far" value={env.fogFar} min={10} max={600} step={1} onChange={(v) => setEnvLive({ fogFar: Math.max(v, env.fogNear + 5) })} />
        <Vec3Fields label="Sun position" value={env.directionalPosition} step={1} onChange={(v) => setEnv({ directionalPosition: v })} />
        <div className="grid grid-cols-2 gap-x-3">
          <ToggleRow label="Ground plane" value={env.showGround} onChange={(v) => setEnv({ showGround: v })} />
          <ToggleRow label="Shadows" value={env.shadows} onChange={(v) => setEnv({ shadows: v })} />
        </div>
      </div>
    </Section>
  );
}
