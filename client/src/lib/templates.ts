// The four starter templates. Each is a complete, editable scene document —
// camera, environment, lighting, and real objects — built from procedural
// geometry definitions. Selecting a template creates a project initialized
// with exactly this scene.

import {
ENV_PRESETS,
blankScene,
makeObject,
type SceneDoc,
type SceneObjectDoc,
type Vec3,
} from "./scene";

export interface TemplateDef {
  slug: string;
  name: string;
  tagline: string;
  description: string;
  build: () => SceneDoc;
}

/** Deterministic scatter so a template looks the same for everyone. */
function scatter(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

type ObjPatch = Omit<Partial<SceneObjectDoc>, "material"> & {
  material?: Partial<SceneObjectDoc["material"]>;
};

function obj(
  type: string,
  name: string,
  position: Vec3,
  patch: ObjPatch = {},
): SceneObjectDoc {
  const base = makeObject(type, name, { position });
  return {
    ...base,
    ...patch,
    material: { ...base.material, ...(patch.material ?? {}) },
  };
}

function mat(color: string, extra: Partial<SceneObjectDoc["material"]> = {}) {
  return { color, ...extra };
}

function floatingIslands(): SceneDoc {
  const scene = blankScene();
  scene.camera = { position: [21, 13, 21], target: [0, 3, 0] };
  scene.environment = {
    ...ENV_PRESETS.find((p) => p.name === "Dreamlike")!.env,
    showGround: false,
    fogNear: 30,
    fogFar: 115,
  };
  const rnd = scatter(42);
  const islands: Array<{ x: number; z: number; y: number; s: number }> = [
    { x: 0, z: 0, y: 2.2, s: 1.6 },
    { x: -11, z: -6, y: 3.6, s: 1.1 },
    { x: 10, z: -9, y: 1.4, s: 0.9 },
    { x: -8, z: 9, y: 4.4, s: 0.8 },
    { x: 12, z: 8, y: 3.1, s: 1.2 },
    { x: 2, z: -14, y: 5, s: 0.7 },
    { x: -16, z: 2, y: 1.8, s: 0.55 },
    { x: 16, z: -2, y: 5.6, s: 0.5 },
  ];
  islands.forEach((isle, i) => {
    const topY = isle.y + isle.s * 0.28;
    scene.objects.push(
      obj("island", `Island ${i + 1}`, [isle.x, isle.y, isle.z], {
        scale: [isle.s, isle.s, isle.s],
        material: mat(i % 2 ? "#4c5f43" : "#54624a", { roughness: 0.9 }),
      }),
    );
    scene.objects.push(
      obj("tree", `Island Tree ${i + 1}`, [isle.x + 0.4, topY, isle.z - 0.3], {
        scale: [0.8, 0.8, 0.8],
      }),
    );
    // Grass and a weathered rock on the larger isles give the tops texture.
    if (isle.s >= 0.9) {
      scene.objects.push(
        obj("grass", `Island Grass ${i + 1}`, [isle.x - isle.s * 0.7, topY, isle.z + isle.s * 0.5], {
          scale: [0.9, 0.9, 0.9],
        }),
      );
      scene.objects.push(
        obj("rock", `Island Rock ${i + 1}`, [isle.x + isle.s * 0.8, topY + 0.1, isle.z + isle.s * 0.6], {
          scale: [0.45, 0.4, 0.45],
          rotation: [0, rnd() * Math.PI, 0],
        }),
      );
    }
    if (i % 2 === 0) {
      scene.objects.push(
        obj("crystal", `Sky Crystal ${i + 1}`, [isle.x - 1.2, isle.y + isle.s + 0.6, isle.z + 0.8], {
          scale: [0.6, 0.6, 0.6],
          rotation: [0.3, rnd() * 2, 0.2],
        }),
      );
    }
  });
  // A small shrine on the main island: an arch flanked by worn pillars.
  scene.objects.push(obj("arch", "Island Shrine", [0, 2.2 + 1.6 * 0.28, 0.9], { scale: [0.85, 0.85, 0.85] }));
  scene.objects.push(obj("pillar", "Shrine Pillar A", [-1.7, 2.2 + 1.6 * 0.28, 0.9], { scale: [0.7, 0.6, 0.7] }));
  scene.objects.push(obj("pillar", "Shrine Pillar B", [1.7, 2.2 + 1.6 * 0.28, 0.9], { scale: [0.7, 0.45, 0.7] }));
  // Free-floating crystals drifting between the isles.
  for (let i = 0; i < 4; i++) {
    scene.objects.push(
      obj("crystal", `Drift Crystal ${i + 1}`, [-9 + rnd() * 18, 4.5 + rnd() * 3.5, -8 + rnd() * 16], {
        scale: [0.35 + rnd() * 0.25, 0.35 + rnd() * 0.25, 0.35 + rnd() * 0.25],
        rotation: [rnd(), rnd() * 2, rnd()],
      }),
    );
  }
  for (let i = 0; i < 7; i++) {
    scene.objects.push(
      obj("cloud", `Drift Cloud ${i + 1}`, [-18 + rnd() * 36, 7 + rnd() * 5, -16 + rnd() * 30], {
        scale: [1 + rnd(), 1, 1 + rnd() * 0.5],
      }),
    );
  }
  // Low cloud bank beneath the archipelago for depth.
  for (let i = 0; i < 3; i++) {
    scene.objects.push(
      obj("cloud", `Low Cloud ${i + 1}`, [-12 + rnd() * 24, -1.5 + rnd() * 1.5, -10 + rnd() * 20], {
        scale: [1.8 + rnd(), 1.1, 1.5 + rnd() * 0.5],
        material: mat("#c9c2dd", { roughness: 1 }),
      }),
    );
  }
  scene.objects.push(
    obj("ring", "Halo Ring", [0, 9, 0], {
      scale: [2.2, 2.2, 2.2],
      rotation: [Math.PI / 2.4, 0, 0],
    }),
  );
  scene.objects.push(
    obj("ring", "Halo Ring Minor", [0, 9, 0], {
      scale: [1.35, 1.35, 1.35],
      rotation: [Math.PI / 1.9, 0.5, 0.2],
      material: mat("#64d9ff", { emissive: "#64d9ff", emissiveIntensity: 0.7, roughness: 0.3 }),
    }),
  );
  return scene;
}

function neonCity(): SceneDoc {
  const scene = blankScene();
  scene.camera = { position: [20, 13, 20], target: [0, 3, 0] };
  scene.environment = { ...ENV_PRESETS.find((p) => p.name === "Neon")!.env, groundColor: "#0d0a1f" };
  const rnd = scatter(7);
  const neonColors = ["#64d9ff", "#9275ff", "#ff6ec7", "#64ffd9"];
  let n = 0;
  for (let gx = -3; gx <= 3; gx++) {
    for (let gz = -3; gz <= 3; gz++) {
      if (Math.abs(gx) <= 1 && Math.abs(gz) <= 1) continue;
      if (rnd() < 0.25) continue;
      const h = 2.5 + rnd() * 7;
      n++;
      scene.objects.push(
        obj("building", `Tower ${n}`, [gx * 5.4, 0, gz * 5.4], {
          scale: [1, h / 3, 1],
          material: mat(rnd() > 0.5 ? "#232a44" : "#2c3352", { roughness: 0.35, metalness: 0.3 }),
        }),
      );
      if (rnd() > 0.45) {
        const c = neonColors[Math.floor(rnd() * neonColors.length)]!;
        scene.objects.push(
          obj("cube", `Neon Sign ${n}`, [gx * 5.4, h + 0.35, gz * 5.4], {
            scale: [1.7, 0.14, 0.14],
            material: mat(c, { emissive: c, emissiveIntensity: 2.2, roughness: 0.4 }),
          }),
        );
      }
      // A vertical light strip down one face of taller towers.
      if (h > 6 && rnd() > 0.4) {
        const c = neonColors[Math.floor(rnd() * neonColors.length)]!;
        scene.objects.push(
          obj("cube", `Light Strip ${n}`, [gx * 5.4 + 0.85, h / 2, gz * 5.4], {
            scale: [0.08, h * 0.85, 0.08],
            material: mat(c, { emissive: c, emissiveIntensity: 1.8, roughness: 0.4 }),
          }),
        );
      }
    }
  }
  // Streets: two dark crossing slabs that read as roads between the blocks.
  scene.objects.push(
    obj("platform", "Avenue East–West", [0, 0.03, 0], {
      scale: [16, 0.1, 0.9],
      material: mat("#08070f", { roughness: 0.85 }),
    }),
  );
  scene.objects.push(
    obj("platform", "Avenue North–South", [0, 0.04, 0], {
      scale: [0.9, 0.1, 16],
      material: mat("#08070f", { roughness: 0.85 }),
    }),
  );
  scene.objects.push(
    obj("platform", "Central Plaza", [0, 0.12, 0], {
      scale: [3.4, 0.5, 3.4],
      material: mat("#171233", { roughness: 0.4 }),
    }),
  );
  scene.objects.push(
    obj("crystal", "Core Crystal", [0, 2.6, 0], {
      scale: [1.1, 1.4, 1.1],
      material: mat("#9275ff", { emissive: "#9275ff", emissiveIntensity: 1.4, roughness: 0.15 }),
    }),
  );
  // A transit ring circling high above the plaza.
  scene.objects.push(
    obj("ring", "Transit Ring", [0, 11, 0], {
      scale: [7, 7, 7],
      rotation: [Math.PI / 2, 0, 0],
      material: mat("#64d9ff", { emissive: "#64d9ff", emissiveIntensity: 1.1, roughness: 0.3 }),
    }),
  );
  const lampSpots: Vec3[] = [[-4, 0, -4], [4, 0, -4], [-4, 0, 4], [4, 0, 4], [0, 0, -5.5], [0, 0, 5.5]];
  lampSpots.forEach((p, i) => {
    scene.objects.push(
      obj("lamp", `Street Lamp ${i + 1}`, p, {
        material: mat("#1c2130", { emissive: "#64d9ff", emissiveIntensity: 2 }),
      }),
    );
  });
  return scene;
}

function mysticForest(): SceneDoc {
  const scene = blankScene();
  scene.camera = { position: [16, 9, 16], target: [0, 1.5, 0] };
  scene.environment = {
    ...ENV_PRESETS.find((p) => p.name === "Sunrise")!.env,
    background: "#1d2b22",
    groundColor: "#22331f",
    fogColor: "#24382a",
    fogNear: 26,
    fogFar: 95,
  };
  const rnd = scatter(123);
  for (let i = 0; i < 26; i++) {
    const angle = rnd() * Math.PI * 2;
    const radius = 6 + rnd() * 17;
    const x = Math.cos(angle) * radius;
    const z = Math.sin(angle) * radius;
    const s = 0.8 + rnd() * 0.9;
    scene.objects.push(
      obj(rnd() > 0.45 ? "pine" : "tree", `${rnd() > 0.45 ? "Pine" : "Tree"} ${i + 1}`, [x, 0, z], {
        scale: [s, s * (0.9 + rnd() * 0.5), s],
        rotation: [0, rnd() * Math.PI, 0],
      }),
    );
  }
  for (let i = 0; i < 9; i++) {
    const angle = rnd() * Math.PI * 2;
    const radius = 3 + rnd() * 15;
    scene.objects.push(
      obj("rock", `Forest Rock ${i + 1}`, [Math.cos(angle) * radius, 0.25, Math.sin(angle) * radius], {
        scale: [0.6 + rnd(), 0.5 + rnd() * 0.6, 0.6 + rnd()],
        rotation: [0, rnd() * Math.PI, 0],
      }),
    );
  }
  for (let i = 0; i < 18; i++) {
    scene.objects.push(
      obj("grass", `Grass Tuft ${i + 1}`, [(rnd() - 0.5) * 34, 0, (rnd() - 0.5) * 34], {
        scale: [0.8 + rnd() * 0.9, 0.8 + rnd() * 0.9, 0.8 + rnd() * 0.9],
      }),
    );
  }
  // Fallen logs resting on the forest floor.
  for (let i = 0; i < 3; i++) {
    const angle = rnd() * Math.PI * 2;
    const radius = 5 + rnd() * 10;
    scene.objects.push(
      obj("cylinder", `Fallen Log ${i + 1}`, [Math.cos(angle) * radius, 0.32, Math.sin(angle) * radius], {
        scale: [0.32, 2 + rnd(), 0.32],
        rotation: [0, 0, Math.PI / 2],
        material: mat("#5d4128", { roughness: 0.95 }),
      }),
    );
  }
  // Fireflies: small warm embers hovering over the clearing.
  for (let i = 0; i < 9; i++) {
    scene.objects.push(
      obj("sphere", `Firefly ${i + 1}`, [(rnd() - 0.5) * 16, 0.9 + rnd() * 1.8, (rnd() - 0.5) * 16], {
        scale: [0.09, 0.09, 0.09],
        material: mat("#ffe9a8", { emissive: "#ffca55", emissiveIntensity: 2.4, roughness: 0.4 }),
      }),
    );
  }
  scene.objects.push(obj("arch", "Ancient Arch", [0, 0, 0], { scale: [1.6, 1.6, 1.6] }));
  scene.objects.push(
    obj("crystal", "Forest Crystal", [1.8, 0.7, 1.2], {
      material: mat("#76d6a1", { emissive: "#2c7a4b", emissiveIntensity: 1, roughness: 0.2 }),
    }),
  );
  scene.objects.push(
    obj("crystal", "Forest Crystal Small", [2.6, 0.4, 0.4], {
      scale: [0.5, 0.5, 0.5],
      material: mat("#76d6a1", { emissive: "#2c7a4b", emissiveIntensity: 0.9, roughness: 0.2 }),
    }),
  );
  scene.objects.push(obj("pillar", "Ruin Pillar A", [-3.4, 0, -1.5], { scale: [1, 0.8, 1] }));
  scene.objects.push(obj("pillar", "Ruin Pillar B", [-3.4, 0, 2.6], { scale: [1, 0.55, 1] }));
  scene.objects.push(obj("pillar", "Ruin Pillar C", [3.6, 0, -2.8], { scale: [1, 0.35, 1] }));
  // Lanterns marking a path through the ruins.
  const lanternSpots: Vec3[] = [[-1.6, 0, 3.4], [1.8, 0, -3.2], [4.2, 0, 1.6]];
  lanternSpots.forEach((p, i) => {
    scene.objects.push(
      obj("lamp", `Forest Lantern ${i + 1}`, p, {
        scale: [0.8, 0.8, 0.8],
        material: mat("#2c3242", { emissive: "#ffb45e", emissiveIntensity: 2 }),
      }),
    );
  });
  return scene;
}

function dreamscape(): SceneDoc {
  const scene = blankScene();
  scene.camera = { position: [17, 11, 17], target: [0, 2, 0] };
  scene.environment = {
    ...ENV_PRESETS.find((p) => p.name === "Sunset")!.env,
    showGround: false,
  };
  const palette = ["#9275ff", "#ff9ecb", "#64d9ff", "#ffd9a0", "#a8ffb8"];
  const rnd = scatter(99);
  for (let i = 0; i < 9; i++) {
    const angle = (i / 9) * Math.PI * 2;
    const radius = i === 0 ? 0 : 8 + rnd() * 6;
    const x = Math.cos(angle) * radius;
    const z = Math.sin(angle) * radius;
    const y = 1 + rnd() * 3.5;
    const s = 0.9 + rnd() * 0.9;
    scene.objects.push(
      obj("platform", `Dream Platform ${i + 1}`, [x, y, z], {
        scale: [s * 2.2, 0.6, s * 2.2],
        material: mat(palette[i % palette.length]!, { roughness: 0.5 }),
      }),
    );
    if (i % 2 === 0) {
      scene.objects.push(
        obj("sphere", `Dream Orb ${i + 1}`, [x, y + 1.8, z], {
          scale: [0.7, 0.7, 0.7],
          material: mat(palette[(i + 2) % palette.length]!, {
            emissive: palette[(i + 2) % palette.length]!,
            emissiveIntensity: 0.8,
            roughness: 0.25,
          }),
        }),
      );
    } else {
      scene.objects.push(obj("torus", `Dream Ring ${i + 1}`, [x, y + 1.9, z], {
        rotation: [rnd(), rnd(), 0],
        material: mat(palette[(i + 1) % palette.length]!, { roughness: 0.3, metalness: 0.4 }),
      }));
    }
  }
  for (let i = 0; i < 6; i++) {
    scene.objects.push(
      obj("cloud", `Dream Cloud ${i + 1}`, [(rnd() - 0.5) * 30, 6 + rnd() * 5, (rnd() - 0.5) * 30], {
        material: mat("#f2d8e8", { roughness: 1 }),
      }),
    );
  }
  // A staircase of small platforms climbing toward the sculpture.
  for (let i = 0; i < 3; i++) {
    scene.objects.push(
      obj("platform", `Dream Step ${i + 1}`, [3.4 + i * 1.9, 1.7 + i * 0.55, 3.4 + i * 0.6], {
        scale: [0.65, 0.35, 0.65],
        material: mat(palette[(i + 1) % palette.length]!, { roughness: 0.5 }),
      }),
    );
  }
  // Distant stars: tiny emissive points ringing the void.
  for (let i = 0; i < 22; i++) {
    const angle = rnd() * Math.PI * 2;
    const radius = 26 + rnd() * 16;
    const c = palette[Math.floor(rnd() * palette.length)]!;
    scene.objects.push(
      obj("sphere", `Dream Star ${i + 1}`, [Math.cos(angle) * radius, 6 + rnd() * 14, Math.sin(angle) * radius], {
        scale: [0.16, 0.16, 0.16],
        material: mat(c, { emissive: c, emissiveIntensity: 1.6, roughness: 0.4 }),
      }),
    );
  }
  scene.objects.push(
    obj("sculpture", "Dream Sculpture", [0, 3.4, 0], {
      scale: [1.3, 1.3, 1.3],
      material: mat("#ffd9a0", { metalness: 0.9, roughness: 0.2, emissive: "#7a4d12", emissiveIntensity: 0.4 }),
    }),
  );
  return scene;
}

export const TEMPLATES: TemplateDef[] = [
  {
    slug: "floating-islands",
    name: "Floating Islands",
    tagline: "Skybound isles and drifting clouds",
    description: "A serene archipelago suspended in a dreamlike sky — grassy islands, sky crystals, and a halo ring to build around.",
    build: floatingIslands,
  },
  {
    slug: "neon-city",
    name: "Neon City",
    tagline: "A cyberpunk grid after dark",
    description: "Tower blocks, glowing signage, and a crystal core plaza under a neon night sky. Built for bold color and light.",
    build: neonCity,
  },
  {
    slug: "mystic-forest",
    name: "Mystic Forest",
    tagline: "Pines, ruins, and morning mist",
    description: "A low-poly forest at sunrise with ancient ruins, scattered rocks, and a glowing crystal hidden among the trees.",
    build: mysticForest,
  },
  {
    slug: "dreamscape",
    name: "Dreamscape",
    tagline: "Surreal platforms in a sunset void",
    description: "Floating pastel platforms, orbs, and rings drifting through a sunset sky. A surreal starting point with no ground at all.",
    build: dreamscape,
  },
];

export function templateBySlug(slug: string | null | undefined): TemplateDef | null {
  if (!slug) return null;
  return TEMPLATES.find((t) => t.slug === slug) ?? null;
}
