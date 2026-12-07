# WORLDS — Build beyond imagination

WORLDS is an interactive 3D world builder: create, edit, save, publish, and
explore immersive 3D environments in the browser. Pick a template or start
from a blank scene, place procedural 3D objects, tune materials and atmosphere,
then publish your world to a public gallery where anyone can walk through it
in first-person Explore mode.

> **Snapshot note:** this repository is a source snapshot of the WORLDS web
> artifact as built on the Muse platform (December 2026). It was originally
> specified for Next.js App Router + PostgreSQL, but the implementation runs
> on the Muse artifact runtime instead: a React client + typed server actions
> + SQLite via Drizzle ORM. In-app views replace URL routes, and
> platform-verified identity replaces password auth. All functional
> requirements are preserved; only the hosting mechanics differ
> (see `DATA-PLAN.md`).

## Features

- **Editorial landing page** — full-viewport live 3D hero with oversized
  Instrument Serif display type, editorial section numbering (N°01–N°04),
  and an asymmetric template showcase with live 3D previews.
- **Dashboard** — your world projects, most recently edited first, with
  search, duplicate, and delete.
- **4 hand-authored templates**, each with its own identity:
  - **Floating Islands** — shrine, drift crystals, low cloud bank
  - **Neon City** — streets, vertical light strips, transit ring
  - **Mystic Forest** — fallen logs, fireflies, lanterns
  - **Dreamscape** — steps and a star ring
- **Full 3D editor**
  - 22 procedural object types (Primitives: Cube, Sphere, Cylinder, Plane,
    Cone, Torus, Capsule; Environment: Tree, Pine Tree, Rock, Grass Tuft,
    Mountain, Cloud, Lamp, Building, Platform; Decorative: Floating Island,
    Crystal, Pillar, Arch, Sculpture, Halo Ring) — all real Three.js geometry
    generated in code, no external models.
  - Transform gizmos (move / rotate / scale), scene hierarchy, selection.
  - Material editor with 5 presets (Matte, Glossy, Metallic, Glass-like,
    Emissive) plus per-object color, roughness, metalness, opacity, and
    emissive controls.
  - Environment editor with 6 atmosphere presets (Sunrise, Sunset, Midnight,
    Neon, Overcast, Dreamlike): background, ground, fog, lighting, exposure,
    shadows.
  - Undo/redo, keyboard shortcuts, debounced autosave to SQLite.
- **Publishing & gallery** — publish a world to the public gallery with real
  view and like counts (one row per like, one row per recorded view); public
  worlds open in a view-only 3D viewer.
- **Explore mode** — first-person walkthrough with pointer lock, WASD
  movement, sprint, and jump.
- **Persistence** — scenes are stored as versioned JSON documents in SQLite
  (one row per project); object count per scene is capped at 300 by
  validation.

## Art direction (redesign, 2026-12-07)

The interface was redesigned as an independent creative-technology studio
product — not a generic SaaS landing page:

- **Typography:** Instrument Serif (expressive display, italic manifesto
  headlines) + Manrope (interface) + IBM Plex Mono (technical metadata).
- **Composition:** asymmetric, editorial; deliberate negative space; the 3D
  environment is the dominant visual element, never a side illustration.
- **Color & surface:** layered charcoals (`#0a0a0b` / `#121214` / `#1b1b1f`)
  instead of flat black; sharp corners; violet and cyan kept as restrained
  accents. No glassmorphism, no glowing borders.
- **Scenes:** hemisphere bounce light, warm fill light, soft shadows, fog,
  and richer building / tree / cloud / crystal geometry.

## Tech stack (as implemented)

| Layer | Technology |
| --- | --- |
| Runtime / package manager | Bun 1.3.10 |
| Client | React 19.2, TypeScript 5.6 |
| 3D | Three.js 0.187, React Three Fiber 9, React Three Drei 10 |
| Styling | Tailwind CSS 4.1, Google Fonts (Instrument Serif / Manrope / IBM Plex Mono) |
| State | Zustand 5, TanStack React Query 5 |
| Server | Typed server actions (`@hatch/space-sdk`), Zod 4 validation |
| Data | Drizzle ORM 0.45, SQLite (libsql) |
| Icons / charts | lucide-react, Recharts |

## Project structure

```
.
├── client/                  # React client
│   ├── src/
│   │   ├── App.tsx          # App shell + view routing
│   │   ├── main.tsx         # Entry point
│   │   ├── api.ts           # Typed client for server actions
│   │   ├── theme.css        # Design system (fonts, palette, editorial styles)
│   │   ├── lib/
│   │   │   ├── scene.ts     # Object catalog (22 types), material & env presets
│   │   │   ├── templates.ts # The 4 hand-authored template scenes
│   │   │   ├── store.ts     # Zustand editor store (selection, undo/redo)
│   │   │   └── ops.ts       # Scene operations
│   │   └── components/
│   │       ├── Views.tsx        # Landing, dashboard, gallery, world pages
│   │       ├── Editor.tsx       # Editor shell
│   │       ├── EditorPanels.tsx # Hierarchy, inspector, material/env panels
│   │       ├── EditorViewport.tsx # Gizmo viewport
│   │       ├── SceneObjects.tsx # Procedural Three.js object rendering
│   │       ├── WorldCanvas.tsx  # Shared 3D canvas + lighting/fog
│   │       ├── ExploreMode.tsx  # First-person controls
│   │       └── ui.tsx           # Shared UI primitives
│   ├── build.mjs            # Client bundle (via @hatch/space-sdk)
│   └── index.html
├── server/
│   └── src/
│       ├── actions.ts     # Server actions: list/get/create/save/duplicate/
│       │                  # delete/publish/unpublish, gallery, likes, stats
│       ├── schema.ts      # Drizzle tables: projects, world_likes, world_views
│       └── sceneSchema.ts # Zod validation for scene documents
├── drizzle/               # SQL migrations (0001 initial, 0002 worlds core tables)
├── DATA-PLAN.md           # Data provenance, stack adaptation notes, growth/ordering rules
├── AGENTS.md              # Notes for working on this artifact
└── space.json             # Artifact manifest (slug: worlds)
```

## Data model

- `projects` — one row per world: title, description, template slug,
  `sceneJson` (versioned scene document), `visibility` (`private` /
  `public`), owner id, created/updated/published timestamps.
- `world_likes` — one row per like on a published world.
- `world_views` — one row per recorded view of a published world.
- Gallery ordering is by `publishedAt` desc; dashboard by `updatedAt` desc.
  Like/view counts are aggregated from real rows only.

## Development

```bash
bun install
bun run typecheck   # tsc --noEmit for client and server
bun run build       # build:server + build:client
```

> **Platform dependency:** `@hatch/space-sdk` is referenced as a local file
> (`file:/opt/hatch/skills/spaces/ts-runtime/dist/space-sdk.tgz`) and the
> client bundle is produced through the Muse space SDK. Running this
> snapshot outside the Muse platform requires providing that SDK (or an
> equivalent build entry) and a SQLite database; `app.db` (user data) is
> intentionally not included in this repository.

## What is not in this snapshot

- `app.db` and `app.db-*` — user-created worlds and likes/views are user
  data and are excluded.
- `node_modules/`, build outputs (`client/dist`, `server/dist`,
  `.space-build/`), caches (`.bun-cache/`), audit screenshots, harness
  files, and the binary app icon (`icon.webp`).
- All 3D content is procedural and generated in code, so no binary assets
  are needed to run the app.

## License

No license file is included in this snapshot.
