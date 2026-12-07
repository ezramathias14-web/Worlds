# Data Plan

## Context provenance
- The verbatim build request is the full WORLDS specification (sections 1-29): a working 3D world builder with editor, templates, persistence, publishing, gallery, and first-person explore mode. It is the sole source of requirements; no parent-conversation facts beyond the spec are applied.
- Stack adaptation: the spec asks for Next.js/Postgres-style routing, but this platform is a React client + typed server actions + SQLite/Drizzle runtime. All functional requirements are preserved; only the hosting mechanics change (in-app views instead of URL routes, platform-verified identity instead of password auth). This is recorded here rather than silently dropped.

## Tested sources
No external data sources are used. All 3D content is procedural Three.js geometry generated in code (primitives and composite low-poly objects: trees, rocks, buildings, crystals, etc.). Templates (Floating Islands, Neon City, Mystic Forest, Dreamscape) are hand-authored scene documents in code, not fetched data. Project data is user-created and stored in the artifact's own SQLite database via server actions.

### Web fonts
**Used by**: client theme.css @import (Instrument Serif for display type, Manrope for interface text, IBM Plex Mono for technical metadata — the art-direction redesign replaced Space Grotesk/Inter with this editorial pairing)
**Test command**: fonts are loaded via the standard Google Fonts CSS import already scaffolded in the template's theme.css; system-font fallbacks are declared so the UI remains correct if the font CDN is unreachable.
**Processing**: display=swap; font stacks fall back to system-ui / ui-monospace.

## Art-direction redesign (2026-12-07)
- Full-bleed cinematic hero: the live Floating Islands scene fills the viewport with oversized Instrument Serif type set into it; editorial section numbering (N°01–N°04) replaces SaaS feature cards.
- Template showcase is asymmetric/editorial (featured vs. secondary scale), on both the landing page and the template picker; all previews remain live 3D scenes.
- Palette moved to layered charcoals (#0a0a0b / #121214 / #1b1b1f) with sharp corners; violet/cyan kept only as restrained accents.
- Template scenes enriched (shrine + drift crystals + low cloud bank on Floating Islands; streets, light strips, transit ring in Neon City; fallen logs, fireflies, lanterns in Mystic Forest; steps and star ring in Dreamscape) and scene lighting upgraded (hemisphere bounce, warm fill light, soft shadows, richer building/cloud/crystal geometry). No data model, actions, or scene schema changed.

## Long-term data behavior
- **Refresh policy**: none — no external feeds. Project lists refetch via React Query invalidation after every write.
- **Growth**: one row per project (scene stored as versioned JSON), one row per like, one row per recorded view of a published world. Object count per scene capped at 300 in validation.
- **Ordering**: dashboard projects by updatedAt desc; gallery by publishedAt desc with like/view counts aggregated from real rows only.
- **Time semantics**: createdAt/updatedAt/publishedAt are creation instants stored as timestamp_ms and rendered viewer-local.

## Rejected approaches
- **Tried**: Next.js App Router + route handlers as literally specified.
  **Why rejected**: the artifact runtime is a single-page React client with typed server actions; URL routes like /editor/[id] are implemented as in-app views with identical behavior.
- **Tried**: password auth (Auth.js/Better Auth) as literally specified.
  **Why rejected**: identity on this platform is platform-verified; projects are scoped to the current viewer server-side. No fake login screen is shipped.
- **Tried**: GLB/GLTF asset import (spec section 22, marked optional/if feasible).
  **Why rejected**: binary upload + runtime model loading adds large risk for a prototype whose object library is fully procedural; the spec itself marks it optional. Noted as a known limitation.
