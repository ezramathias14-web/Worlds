// Shared editor operations used by the panels, toolbar, and keyboard
// shortcuts, so every entry point performs the exact same store mutation.

import { CATALOG, catalogEntry, makeObject, uid, type SceneObjectDoc } from "./scene";
import { useEditorStore } from "./store";

export function addObject(type: string) {
  const entry = catalogEntry(type);
  const state = useEditorStore.getState();
  const count = state.scene.objects.filter((o) => o.type === type).length;
  const offset = (count % 5) * 1.5;
  const obj = makeObject(type, `${entry.label} ${count + 1}`, {
    position: [offset - 3, entry.y, offset - 3],
    material: { ...makeObject(type, "tmp").material, ...entry.material },
    ...(entry.scale ? { scale: entry.scale } : {}),
  });
  state.commit({ ...state.scene, objects: [...state.scene.objects, obj] });
  state.select(obj.id);
  if (state.mode === "select") state.setMode("translate");
  return obj.id;
}

export function duplicateObject(id: string) {
  const state = useEditorStore.getState();
  const source = state.scene.objects.find((o) => o.id === id);
  if (!source) return;
  const copy: SceneObjectDoc = {
    ...source,
    id: uid(),
    name: `${source.name} copy`,
    position: [source.position[0] + 1.2, source.position[1], source.position[2] + 1.2],
    material: { ...source.material },
  };
  state.commit({ ...state.scene, objects: [...state.scene.objects, copy] });
  state.select(copy.id);
}

export function deleteObject(id: string) {
  const state = useEditorStore.getState();
  state.commit({ ...state.scene, objects: state.scene.objects.filter((o) => o.id !== id) });
  if (state.selectedId === id) state.select(null);
}

export function renameObject(id: string, name: string) {
  const state = useEditorStore.getState();
  state.patchObject(id, { name });
}

export function toggleObjectVisible(id: string) {
  const state = useEditorStore.getState();
  const obj = state.scene.objects.find((o) => o.id === id);
  if (!obj) return;
  state.patchObject(id, { visible: !obj.visible });
}

export { CATALOG };
