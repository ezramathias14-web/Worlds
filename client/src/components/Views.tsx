// Top-level views: landing, dashboard, template picker, public gallery,
// public world page, and profile/settings. Data comes straight from server
// actions via React Query — no local copies of server state.

import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
ArrowRight,
Compass,
Copy,
Eye,
Globe,
Heart,
Loader2,
Lock,
MousePointer2,
Pencil,
Play,
Plus,
Search,
Sparkles,
Trash2,
User,
} from "lucide-react";
import { api, type ApiResponse } from "../api";
import { actionFields } from "@hatch/space-sdk/fields" with { type: "macro" };
import type { Actions } from "../../../server/src/actions";
import { blankScene } from "../lib/scene";
import { TEMPLATES, templateBySlug } from "../lib/templates";
import { ScenePreview, WorldMeta, WorldThumb, formatDate, type View } from "./ui";

const FIELDS = actionFields<typeof Actions>();

type Project = ApiResponse<typeof api, "listProjects">["projects"][number];
type World = ApiResponse<typeof api, "listWorlds">["worlds"][number];

const displayFont = { fontFamily: "'Instrument Serif', serif" } as const;
const monoFont = { fontFamily: "'IBM Plex Mono', monospace" } as const;

function useCreateProject(go: (v: View) => void) {
  return useMutation({
    mutationFn: async (input: { title: string; templateSlug: string | null }) => {
      const template = templateBySlug(input.templateSlug);
      const scene = template ? template.build() : blankScene();
      return await api.createProject({
        title: input.title,
        description: template ? template.description : "",
        templateSlug: input.templateSlug,
        scene,
      });
    },
    onSuccess: (res) => go({ name: "editor", projectId: res.id }),
  });
}

// ---------------------------------------------------------------------------
// Landing
// ---------------------------------------------------------------------------

export function Landing({ go }: { go: (v: View) => void }) {
  const heroScene = useMemo(() => TEMPLATES[0]!.build(), []);
  const worldsQuery = useQuery({
    queryKey: ["worlds", ""],
    queryFn: async () => await api.listWorlds({}),
  });
  const featured = (worldsQuery.data?.worlds ?? []).slice(0, 3);

  return (
    <main>
      {/* ——— Hero: the 3D environment is the page. Oversized serif type is
          set into the scene itself; metadata sits in the corners like a
          gallery placard. ——— */}
      <section className="relative border-b border-[#26262b]">
        <div className="relative h-[92svh] max-h-[880px] min-h-[560px]">
          <ScenePreview scene={heroScene} className="absolute inset-0 h-full w-full" />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0a0a0b] via-transparent to-[#0a0a0b]/50" />
          <div
            className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between px-4 pt-5 font-mono text-[10px] tracking-[0.24em] text-white/55 sm:px-6"
            style={monoFont}
          >
            <span>CREATIVE TECHNOLOGY STUDIO</span>
            <span className="hidden md:inline">SCENE N°001 — FLOATING ISLANDS</span>
            <span>EST. 2026</span>
          </div>
          <div className="pointer-events-none absolute inset-x-0 bottom-0">
            <div className="mx-auto max-w-7xl px-4 pb-9 sm:px-6">
              <h1
                className="leading-[0.92] text-white"
                style={{ ...displayFont, fontSize: "clamp(58px, 11.5vw, 156px)" }}
              >
                Build beyond
                <br />
                <span className="italic">imagination.</span>
              </h1>
              <div className="mt-7 flex flex-wrap items-end justify-between gap-x-10 gap-y-6">
                <p className="max-w-md text-[15px] leading-relaxed text-[#cfcfd3]">
                  WORLDS is a studio for building interactive 3D environments in your browser —
                  no installs, no professional 3D software. Shape a scene, tune its light and
                  atmosphere, then step inside and walk through it.
                </p>
                <div className="pointer-events-auto flex flex-wrap items-center gap-3">
                  <button
                    onClick={() => go({ name: "templates" })}
                    className="flex items-center gap-2 bg-[#f2f1ec] px-6 py-3.5 text-[14px] font-semibold text-[#0a0a0b] transition-colors hover:bg-white"
                  >
                    Create Your World <ArrowRight size={16} />
                  </button>
                  <button
                    onClick={() => go({ name: "gallery" })}
                    className="flex items-center gap-2 border border-white/35 px-6 py-3.5 text-[14px] text-white transition-colors hover:border-white"
                  >
                    <Compass size={16} /> Explore Worlds
                  </button>
                </div>
              </div>
            </div>
          </div>
          <div
            className="pointer-events-none absolute right-4 bottom-40 hidden font-mono text-[10px] tracking-[0.2em] text-white/50 lg:block"
            style={{ ...monoFont, writingMode: "vertical-rl" }}
          >
            LIVE SCENE — DRAG TO ORBIT
          </div>
        </div>
        <div
          className="mx-auto flex max-w-7xl flex-wrap gap-x-8 gap-y-2 px-4 py-3.5 font-mono text-[10.5px] tracking-[0.18em] text-[#9b9ba1] sm:px-6"
          style={monoFont}
        >
          <span>REAL-TIME 3D EDITOR</span>
          <span>FIRST-PERSON EXPLORE</span>
          <span>PUBLISH &amp; SHARE</span>
          <span className="ml-auto hidden sm:inline">PROCEDURAL · NO MOCK SCENES</span>
        </div>
      </section>

      {/* ——— N°01 Manifesto ——— */}
      <section className="mx-auto grid max-w-7xl gap-6 px-4 py-16 sm:px-6 sm:py-24 md:grid-cols-12">
        <div className="font-mono text-[10.5px] tracking-[0.24em] text-[#9b9ba1] md:col-span-3" style={monoFont}>
          N°01 — THE STUDIO
        </div>
        <div className="md:col-span-9">
          <p className="max-w-3xl text-[27px] leading-[1.18] text-[#f2f1ec] sm:text-[38px]" style={displayFont}>
            WORLDS is a small studio tool for people who think in places. Not a game engine, not
            a toy — a quiet room where <span className="italic">light, geometry, and atmosphere</span>{" "}
            are yours to arrange.
          </p>
          <p className="mt-6 max-w-xl text-[14.5px] leading-relaxed text-[#bababf]">
            Every scene here is real: real objects you can grab, real light you can tune, a real
            world you can stand inside. Start from one of the studio's starting points below, or
            from nothing at all.
          </p>
        </div>
      </section>

      {/* ——— N°02 Template showcase ——— */}
      <section className="border-t border-[#26262b]">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20">
          <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
            <div>
              <div className="font-mono text-[10.5px] tracking-[0.24em] text-[#9b9ba1]" style={monoFont}>
                N°02 — STARTING POINTS
              </div>
              <h2 className="mt-3 text-[34px] leading-none text-white sm:text-[44px]" style={displayFont}>
                Begin <span className="italic">somewhere.</span>
              </h2>
            </div>
            <p className="max-w-xs text-[13px] leading-relaxed text-[#9b9ba1]">
              Four complete scenes — terrain, light, atmosphere, objects — each one fully editable
              the moment it opens.
            </p>
          </div>
          <div className="grid gap-x-8 gap-y-12 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <TemplateCard slug="floating-islands" go={go} featured />
            </div>
            <div className="lg:col-span-5 lg:pt-28">
              <TemplateCard slug="neon-city" go={go} />
            </div>
            <div className="lg:col-span-5">
              <TemplateCard slug="mystic-forest" go={go} />
            </div>
            <div className="lg:col-span-7 lg:pt-20">
              <TemplateCard slug="dreamscape" go={go} featured />
            </div>
          </div>
        </div>
      </section>

      {/* ——— N°03 Published worlds, when any exist ——— */}
      {featured.length > 0 && (
        <section className="border-t border-[#26262b] bg-[#0d0d0f]">
          <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
            <div className="mb-8 flex flex-wrap items-end justify-between gap-3">
              <div>
                <div className="font-mono text-[10.5px] tracking-[0.24em] text-[#9b9ba1]" style={monoFont}>
                  N°03 — FROM THE GALLERY
                </div>
                <h2 className="mt-3 text-[30px] leading-none text-white sm:text-[38px]" style={displayFont}>
                  Recently <span className="italic">published</span>
                </h2>
              </div>
              <button onClick={() => go({ name: "gallery" })} className="flex items-center gap-1.5 text-[13px] text-[#f2f1ec] underline decoration-[#9275ff] decoration-2 underline-offset-4 hover:decoration-white">
                Browse the gallery <ArrowRight size={14} />
              </button>
            </div>
            <div className="grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
              {featured.map((w) => (
                <WorldCard key={w.id} world={w} go={go} />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ——— N°04 Process: an editorial index, not feature cards ——— */}
      <section className="border-t border-[#26262b]">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20">
          <div className="mb-4 font-mono text-[10.5px] tracking-[0.24em] text-[#9b9ba1]" style={monoFont}>
            N°04 — HOW A WORLD GETS MADE
          </div>
          {[
            {
              n: "01",
              title: "Start from a template",
              body: "Floating islands, a neon city, a mystic forest, or a dreamscape. Every template is a real, fully editable 3D scene — not a picture.",
            },
            {
              n: "02",
              title: "Build with real tools",
              body: "Add from 20+ procedural objects, drag them with transform gizmos, restyle materials, and tune fog, light, and exposure. Undo anything.",
            },
            {
              n: "03",
              title: "Step inside & publish",
              body: "Drop into first-person explore mode and walk your world with WASD. When it feels right, publish it to the gallery for anyone to visit.",
            },
          ].map((step) => (
            <div
              key={step.n}
              className="grid gap-2 border-t border-[#26262b] py-7 md:grid-cols-12 md:gap-6"
            >
              <div className="font-mono text-[12px] text-[#9275ff] md:col-span-2" style={monoFont}>{step.n}</div>
              <h3 className="text-[24px] leading-tight text-white md:col-span-4" style={displayFont}>{step.title}</h3>
              <p className="max-w-xl text-[14px] leading-relaxed text-[#bababf] md:col-span-6">{step.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ——— Final word ——— */}
      <section className="border-t border-[#26262b] bg-[#0d0d0f]">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24">
          <h2 className="max-w-3xl text-[36px] leading-[1.05] text-white sm:text-[54px]" style={displayFont}>
            Your first world is <span className="italic">four clicks away.</span>
          </h2>
          <p className="mt-4 max-w-md text-[14.5px] leading-relaxed text-[#bababf]">
            Pick a template, move a few objects around, change the light. That is already a world.
          </p>
          <button
            onClick={() => go({ name: "templates" })}
            className="mt-8 flex items-center gap-2 bg-[#9275ff] px-6 py-3.5 text-[14px] font-semibold text-white transition-colors hover:bg-[#a78dff]"
          >
            Create Your World <ArrowRight size={16} />
          </button>
        </div>
      </section>
    </main>
  );
}

// ---------------------------------------------------------------------------
// Cards
// ---------------------------------------------------------------------------

export function WorldCard({ world, go }: { world: World; go: (v: View) => void }) {
  return (
    <button
      onClick={() => world.publishedSlug && go({ name: "world", slug: world.publishedSlug })}
      className="group block w-full text-left"
    >
      <div className="aspect-[16/10] w-full overflow-hidden border border-[#26262b] transition-colors group-hover:border-[#4a4a52]">
        <div className="h-full w-full transition-transform duration-500 group-hover:scale-[1.02]">
          <WorldThumb data={world} />
        </div>
      </div>
      <div className="pt-3.5">
        <div className="truncate text-[21px] leading-tight text-white" style={displayFont}>{world.title}</div>
        <p className="mt-1.5 line-clamp-2 min-h-10 text-[12.5px] leading-relaxed text-[#9b9ba1]">
          {world.description || "No description yet."}
        </p>
        <div className="mt-2.5 border-t border-[#26262b] pt-2.5">
          <WorldMeta data={world} />
        </div>
      </div>
    </button>
  );
}

function TemplateCard({
  slug,
  go,
  featured = false,
}: {
  slug: string;
  go: (v: View) => void;
  featured?: boolean;
}) {
  const template = templateBySlug(slug)!;
  const scene = useMemo(() => template.build(), [template]);
  const create = useCreateProject(go);
  const index = TEMPLATES.findIndex((t) => t.slug === slug);
  return (
    <article className="group">
      <div
        className={`relative w-full overflow-hidden border border-[#26262b] transition-colors group-hover:border-[#4a4a52] ${
          featured ? "aspect-[16/10]" : "aspect-[16/11]"
        }`}
      >
        <ScenePreview scene={scene} className="h-full w-full" />
        <div
          className="pointer-events-none absolute top-3 left-3 bg-[#0a0a0b]/80 px-2 py-1 font-mono text-[10px] tracking-[0.18em] text-[#cfcfd3]"
          style={monoFont}
        >
          N°{String(index + 1).padStart(2, "0")} — LIVE SCENE
        </div>
      </div>
      <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3 pt-4">
        <div className={featured ? "max-w-md" : "max-w-sm"}>
          <h3
            className={`leading-none text-white ${featured ? "text-[34px]" : "text-[26px]"}`}
            style={displayFont}
          >
            {template.name}
          </h3>
          <div className="mt-2 font-mono text-[10.5px] tracking-[0.14em] text-[#9b9ba1] uppercase" style={monoFont}>
            {template.tagline}
          </div>
          <p className="mt-2.5 text-[13px] leading-relaxed text-[#9b9ba1]">{template.description}</p>
        </div>
        <div className="flex flex-col items-start gap-2 sm:items-end">
          <button
            onClick={() => create.mutate({ title: template.name, templateSlug: template.slug })}
            disabled={create.isPending}
            className="flex items-center gap-1.5 border border-[#3a3a41] px-4 py-2.5 text-[12.5px] font-medium text-white transition-colors hover:border-[#9275ff] hover:text-white disabled:opacity-60"
          >
            {create.isPending ? <Loader2 size={14} className="animate-spin" /> : <Plus size={14} />}
            Use template
          </button>
          <span className="font-mono text-[10px] tracking-[0.1em] text-[#6b6b73]" style={monoFont}>
            {scene.objects.length} OBJECTS · FULLY EDITABLE
          </span>
        </div>
      </div>
      {create.isError && (
        <p className="mt-2 text-[12px] text-[#ff9d9d]">Could not create the project. Please try again.</p>
      )}
    </article>
  );
}

// ---------------------------------------------------------------------------
// Templates view
// ---------------------------------------------------------------------------

export function Templates({ go }: { go: (v: View) => void }) {
  const create = useCreateProject(go);
  return (
    <main className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16">
      <p className="font-mono text-[10.5px] tracking-[0.24em] text-[#9b9ba1]" style={monoFont}>NEW WORLD — STARTING POINTS</p>
      <h1 className="mt-3 text-[38px] leading-[1.02] text-white sm:text-[54px]" style={displayFont}>
        Choose a <span className="italic">starting point</span>
      </h1>
      <p className="mt-4 max-w-lg text-[14.5px] leading-relaxed text-[#bababf]">
        Each template is a complete scene — terrain, lighting, atmosphere, and objects — that you
        can reshape freely in the editor. What you see is the actual scene, rendering live.
      </p>
      <div className="mt-12 grid gap-x-8 gap-y-14 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <TemplateCard slug="floating-islands" go={go} featured />
        </div>
        <div className="lg:col-span-5 lg:pt-28">
          <TemplateCard slug="neon-city" go={go} />
        </div>
        <div className="lg:col-span-5">
          <TemplateCard slug="mystic-forest" go={go} />
        </div>
        <div className="lg:col-span-7 lg:pt-20">
          <TemplateCard slug="dreamscape" go={go} featured />
        </div>
      </div>
      <div className="mt-16 flex flex-col items-start justify-between gap-4 border-t border-[#26262b] pt-8 sm:flex-row sm:items-center">
        <div>
          <div className="text-[24px] text-white" style={displayFont}>Or start from <span className="italic">nothing.</span></div>
          <p className="mt-1 max-w-md text-[13px] leading-relaxed text-[#9b9ba1]">A blank world: an empty ground plane and default light. Everything in it will be yours.</p>
        </div>
        <button
          onClick={() => create.mutate({ title: "Untitled World", templateSlug: null })}
          disabled={create.isPending}
          className="flex shrink-0 items-center gap-1.5 border border-[#3a3a41] px-5 py-3 text-[13px] font-medium text-white transition-colors hover:border-[#9275ff] disabled:opacity-60"
        >
          {create.isPending ? <Loader2 size={14} className="animate-spin" /> : <Plus size={14} />}
          Blank world
        </button>
      </div>
      {create.isError && (
        <p className="mt-3 text-[12.5px] text-[#ff9d9d]">The blank world could not be created. Please try again.</p>
      )}
    </main>
  );
}

// ---------------------------------------------------------------------------
// Dashboard
// ---------------------------------------------------------------------------

function ProjectCard({ project, go }: { project: Project; go: (v: View) => void }) {
  const queryClient = useQueryClient();
  const [renaming, setRenaming] = useState(false);
  const [draftTitle, setDraftTitle] = useState(project.title);
  const [titleError, setTitleError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ["projects"] });
  const rename = useMutation({
    mutationFn: async () =>
      await api.updateProjectMeta({ id: project.id, title: draftTitle.trim(), description: project.description }),
    onSuccess: () => {
      setRenaming(false);
      invalidate();
    },
  });
  const duplicate = useMutation({
    mutationFn: async () => await api.duplicateProject({ id: project.id }),
    onSuccess: invalidate,
  });
  const remove = useMutation({
    mutationFn: async () => await api.deleteProject({ id: project.id }),
    onSuccess: invalidate,
  });

  return (
    <div className="group">
      <button onClick={() => go({ name: "editor", projectId: project.id })} className="block w-full" aria-label={`Open ${project.title} in the editor`}>
        <div className="aspect-[16/10] w-full overflow-hidden border border-[#26262b] transition-colors group-hover:border-[#4a4a52]">
          <div className="h-full w-full transition-transform duration-500 group-hover:scale-[1.02]">
            <WorldThumb data={project} />
          </div>
        </div>
      </button>
      <div className="pt-3.5">
        {renaming ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!draftTitle.trim()) {
                setTitleError("Give the project a title first.");
                return;
              }
              setTitleError(null);
              rename.mutate();
            }}
            className="flex gap-1.5"
          >
            <input
              {...FIELDS.updateProjectMeta.title}
              autoFocus
              value={draftTitle}
              onChange={(e) => setDraftTitle(e.target.value)}
              aria-label="Project title"
              className="w-full min-w-0 border border-[#9275ff] bg-[#0a0a0b] px-2 py-1.5 text-[13px] text-white outline-none"
            />
            <button type="submit" disabled={rename.isPending} className="bg-[#9275ff] px-2.5 text-[12px] font-medium text-white disabled:opacity-60">
              Save
            </button>
            <button type="button" onClick={() => setRenaming(false)} className="border border-[#26262b] px-2.5 text-[12px] text-[#bababf]">
              Cancel
            </button>
          </form>
        ) : (
          <div className="truncate text-[21px] leading-tight text-white" style={displayFont}>{project.title}</div>
        )}
        {renaming && titleError && <p className="mt-1.5 text-[12px] text-[#ff9d9d]">{titleError}</p>}
        <p className="mt-1 line-clamp-2 min-h-10 text-[12.5px] leading-relaxed text-[#9b9ba1]">
          {project.description || "No description yet."}
        </p>
        <div className="mt-2 flex items-center justify-between">
          <WorldMeta data={project} />
          <span className="font-mono text-[10px] tracking-[0.08em] text-[#6b6b73] uppercase" style={monoFont}>
            Edited {formatDate(project.updatedAt)}
          </span>
        </div>
        <div className="mt-3 flex flex-wrap gap-1.5 border-t border-[#26262b] pt-3">
          <button
            onClick={() => go({ name: "editor", projectId: project.id })}
            className="bg-[#f2f1ec] px-3 py-1.5 text-[12px] font-semibold text-[#0a0a0b] hover:bg-white"
          >
            Open editor
          </button>
          <button
            onClick={() => go({ name: "explore", projectId: project.id, returnTo: { name: "dashboard" } })}
            className="flex items-center gap-1 border border-[#26262b] bg-[#1b1b1f] px-2.5 py-1.5 text-[12px] text-[#e4e4e7] hover:border-[#9b9ba1]"
          >
            <Play size={12} /> Explore
          </button>
          <button
            onClick={() => {
              setDraftTitle(project.title);
              setRenaming(true);
            }}
            aria-label={`Rename ${project.title}`}
            className="rounded border border-[#26262b] bg-[#1b1b1f] p-1.5 text-[#bababf] hover:text-white"
          >
            <Pencil size={13} />
          </button>
          <button
            onClick={() => duplicate.mutate()}
            disabled={duplicate.isPending}
            aria-label={`Duplicate ${project.title}`}
            className="rounded border border-[#26262b] bg-[#1b1b1f] p-1.5 text-[#bababf] hover:text-white disabled:opacity-60"
          >
            <Copy size={13} />
          </button>
          {confirmDelete ? (
            <>
              <button
                onClick={() => remove.mutate()}
                disabled={remove.isPending}
                className="rounded bg-[#8c2f39] px-2.5 py-1.5 text-[12px] font-medium text-white disabled:opacity-60"
              >
                Confirm delete
              </button>
              <button onClick={() => setConfirmDelete(false)} className="rounded border border-[#26262b] px-2.5 py-1.5 text-[12px] text-[#bababf]">
                Keep
              </button>
            </>
          ) : (
            <button
              onClick={() => setConfirmDelete(true)}
              aria-label={`Delete ${project.title}`}
              className="rounded border border-[#26262b] bg-[#1b1b1f] p-1.5 text-[#bababf] hover:text-[#ff9d9d]"
            >
              <Trash2 size={13} />
            </button>
          )}
        </div>
        {(rename.isError || duplicate.isError || remove.isError) && (
          <p className="mt-2 text-[12px] text-[#ff9d9d]">That action failed. Please try again.</p>
        )}
      </div>
    </div>
  );
}

export function Dashboard({ go }: { go: (v: View) => void }) {
  const [search, setSearch] = useState("");
  const projectsQuery = useQuery({
    queryKey: ["projects", search],
    queryFn: async () => await api.listProjects({ search: search || undefined }),
  });
  const projects = projectsQuery.data?.projects ?? [];

  return (
    <main className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-14">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-[10.5px] tracking-[0.24em] text-[#9b9ba1]" style={monoFont}>THE STUDIO — YOUR WORK</p>
          <h1 className="mt-3 text-[38px] leading-none text-white sm:text-[46px]" style={displayFont}>Your <span className="italic">worlds.</span></h1>
          <p className="mt-3 text-[14px] text-[#bababf]">Pick up where you left off, or start something new.</p>
        </div>
        <button
          onClick={() => go({ name: "templates" })}
          className="flex items-center gap-2 bg-[#9275ff] px-5 py-3 text-[13.5px] font-semibold text-white hover:bg-[#a78dff]"
        >
          <Plus size={16} /> Create New World
        </button>
      </div>

      <div className="mt-9 mb-7 flex max-w-md items-center gap-2 border border-[#26262b] bg-[#121214] px-3 py-2">
        <Search size={15} className="shrink-0 text-[#9b9ba1]" />
        <input
          {...FIELDS.listProjects.search}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search your projects…"
          aria-label="Search projects"
          className="w-full bg-transparent text-[13.5px] text-white outline-none placeholder:text-[#6b6b73]"
        />
      </div>

      {projectsQuery.isPending ? (
        <div className="flex items-center gap-2 py-16 text-[#9b9ba1]">
          <Loader2 size={18} className="animate-spin" /> Loading your worlds…
        </div>
      ) : projectsQuery.isError ? (
        <div className="py-16">
          <p className="text-[14px] text-[#ff9d9d]">Your projects could not be loaded.</p>
          <button onClick={() => projectsQuery.refetch()} className="mt-3 rounded border border-[#26262b] bg-[#1b1b1f] px-3 py-1.5 text-[13px] text-white">
            Retry
          </button>
        </div>
      ) : projects.length === 0 ? (
        <div className="rounded-none border border-dashed border-[#2e2e34] bg-[#0e0e10] px-6 py-16 text-center">
          <MousePointer2 size={22} className="mx-auto mb-3 text-[#43434c]" />
          <p className="text-[15px] text-white">{search ? "No projects match that search." : "No worlds yet."}</p>
          <p className="mx-auto mt-1 max-w-sm text-[13px] text-[#9b9ba1]">
            {search
              ? "Try a different title or description."
              : "Create your first world from a template — it takes under a minute to be standing inside it."}
          </p>
          {!search && (
            <button onClick={() => go({ name: "templates" })} className="mt-5 rounded bg-[#9275ff] px-4 py-2 text-[13px] font-medium text-white hover:bg-[#a78dff]">
              Browse templates
            </button>
          )}
        </div>
      ) : (
        <div className="grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
          {projects.map((p) => (
            <ProjectCard key={p.id} project={p} go={go} />
          ))}
        </div>
      )}

      <div className="mt-14 border-t border-[#26262b] pt-8">
        <h2 className="mb-1 text-[22px] text-white" style={displayFont}>Start from a <span className="italic">template</span></h2>
        <p className="mb-4 text-[13px] text-[#9b9ba1]">A complete scene, ready to reshape.</p>
        <div className="flex flex-wrap gap-2">
          {TEMPLATES.map((t) => (
            <TemplateShortcut key={t.slug} slug={t.slug} go={go} />
          ))}
        </div>
      </div>
    </main>
  );
}

function TemplateShortcut({ slug, go }: { slug: string; go: (v: View) => void }) {
  const template = templateBySlug(slug)!;
  const create = useCreateProject(go);
  return (
    <button
      onClick={() => create.mutate({ title: template.name, templateSlug: template.slug })}
      disabled={create.isPending}
      className="flex items-center gap-2 border border-[#26262b] bg-[#121214] px-3.5 py-2 text-[13px] text-[#e4e4e7] transition-colors hover:border-[#9275ff] disabled:opacity-60"
    >
      {create.isPending ? <Loader2 size={14} className="animate-spin" /> : <Sparkles size={14} className="text-[#9275ff]" />}
      {template.name}
    </button>
  );
}

// ---------------------------------------------------------------------------
// Gallery
// ---------------------------------------------------------------------------

export function Gallery({ go }: { go: (v: View) => void }) {
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<"recent" | "popular">("recent");
  const worldsQuery = useQuery({
    queryKey: ["worlds", search],
    queryFn: async () => await api.listWorlds({ search: search || undefined }),
  });
  const worlds = [...(worldsQuery.data?.worlds ?? [])].sort((a, b) =>
    sort === "popular" ? b.likeCount - a.likeCount || b.viewCount - a.viewCount : 0,
  );

  return (
    <main className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-14">
      <p className="font-mono text-[10.5px] tracking-[0.24em] text-[#9b9ba1]" style={monoFont}>PUBLIC GALLERY</p>
      <h1 className="mt-3 text-[38px] leading-none text-white sm:text-[46px]" style={displayFont}>Worlds by <span className="italic">other hands.</span></h1>
      <p className="mt-3 max-w-lg text-[14px] leading-relaxed text-[#bababf]">
        Worlds published by creators. Open one to look around, or step inside in first-person mode.
      </p>
      <div className="mt-9 mb-8 flex flex-wrap items-center gap-3">
        <div className="flex min-w-56 flex-1 items-center gap-2 border border-[#26262b] bg-[#121214] px-3 py-2 max-w-md">
          <Search size={15} className="shrink-0 text-[#9b9ba1]" />
          <input
            {...FIELDS.listWorlds.search}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search published worlds…"
            aria-label="Search published worlds"
            className="w-full bg-transparent text-[13.5px] text-white outline-none placeholder:text-[#6b6b73]"
          />
        </div>
        <div className="flex border border-[#26262b] bg-[#121214] p-0.5" role="group" aria-label="Sort worlds">
          {(["recent", "popular"] as const).map((s) => (
            <button
              key={s}
              onClick={() => setSort(s)}
              className={`px-3 py-1.5 text-[12.5px] ${sort === s ? "bg-[#f2f1ec] font-semibold text-[#0a0a0b]" : "text-[#9b9ba1] hover:text-white"}`}
            >
              {s === "recent" ? "Recently published" : "Most liked"}
            </button>
          ))}
        </div>
      </div>

      {worldsQuery.isPending ? (
        <div className="flex items-center gap-2 py-16 text-[#9b9ba1]">
          <Loader2 size={18} className="animate-spin" /> Loading the gallery…
        </div>
      ) : worlds.length === 0 ? (
        <div className="rounded-none border border-dashed border-[#2e2e34] bg-[#0e0e10] px-6 py-16 text-center">
          <Globe size={22} className="mx-auto mb-3 text-[#43434c]" />
          <p className="text-[15px] text-white">{search ? "No published worlds match that search." : "Nothing published yet."}</p>
          <p className="mx-auto mt-1 max-w-sm text-[13px] text-[#9b9ba1]">
            When a creator publishes a world from the editor, it appears here for everyone to visit.
          </p>
          <button onClick={() => go({ name: "templates" })} className="mt-5 rounded bg-[#9275ff] px-4 py-2 text-[13px] font-medium text-white hover:bg-[#a78dff]">
            Create the first world
          </button>
        </div>
      ) : (
        <div className="grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
          {worlds.map((w) => (
            <WorldCard key={w.id} world={w} go={go} />
          ))}
        </div>
      )}
    </main>
  );
}

// ---------------------------------------------------------------------------
// Public world page
// ---------------------------------------------------------------------------

export function WorldView({ slug, go }: { slug: string; go: (v: View) => void }) {
  const queryClient = useQueryClient();
  const worldQuery = useQuery({
    queryKey: ["world", slug],
    queryFn: async () => await api.getWorld({ slug }),
  });
  const like = useMutation({
    mutationFn: async (projectId: string) => await api.toggleLike({ projectId }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["world", slug] });
      queryClient.invalidateQueries({ queryKey: ["worlds"] });
    },
  });

  if (worldQuery.isPending) {
    return (
      <main className="mx-auto flex max-w-7xl items-center gap-2 px-4 py-20 text-[#9b9ba1]">
        <Loader2 size={18} className="animate-spin" /> Loading world…
      </main>
    );
  }
  if (worldQuery.isError || !worldQuery.data) {
    return (
      <main className="mx-auto max-w-7xl px-4 py-20">
        <p className="text-[16px] text-white">This world is not available.</p>
        <p className="mt-1 text-[13.5px] text-[#9b9ba1]">It may have been unpublished or deleted by its creator.</p>
        <button onClick={() => go({ name: "gallery" })} className="mt-5 rounded border border-[#26262b] bg-[#1b1b1f] px-4 py-2 text-[13px] text-white">
          Back to the gallery
        </button>
      </main>
    );
  }

  const { project, scene, likeCount, viewCount, likedByMe, isOwner } = worldQuery.data;

  return (
    <main>
      <div className="relative border-b border-[#26262b]">
        <ScenePreview scene={scene} autoRotate={false} interactive className="aspect-[16/11] w-full sm:aspect-[21/9]" />
        <div
          className="pointer-events-none absolute top-4 left-4 bg-[#0a0a0b]/80 px-2.5 py-1.5 font-mono text-[10px] tracking-[0.18em] text-[#cfcfd3] sm:left-6"
          style={monoFont}
        >
          PUBLISHED WORLD — DRAG TO LOOK AROUND
        </div>
      </div>
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <button onClick={() => go({ name: "gallery" })} className="mb-6 font-mono text-[11px] tracking-[0.14em] text-[#9b9ba1] hover:text-white" style={monoFont}>
          ← ALL WORLDS
        </button>
        <div className="flex flex-wrap items-start justify-between gap-6">
          <div className="max-w-2xl">
            <h1 className="text-[38px] leading-[1.02] text-white sm:text-[50px]" style={displayFont}>{project.title}</h1>
            <p className="mt-3 max-w-xl text-[14.5px] leading-relaxed text-[#bababf]">
              {project.description || "No description provided by the creator."}
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-[#26262b] pt-4 font-mono text-[10.5px] tracking-[0.12em] text-[#9b9ba1]" style={monoFont}>
              <span className="flex items-center gap-1.5"><Eye size={13} /> {viewCount} VIEWS</span>
              <span className="flex items-center gap-1.5"><Heart size={13} /> {likeCount} LIKES</span>
              <span>{scene.objects.length} OBJECTS</span>
              {project.publishedAt && <span>PUBLISHED {formatDate(project.publishedAt).toUpperCase()}</span>}
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => like.mutate(project.id)}
              disabled={like.isPending}
              className={`flex items-center gap-2 border px-4 py-3 text-[13px] transition-colors disabled:opacity-60 ${
                likedByMe
                  ? "border-[#9275ff] bg-[#9275ff]/15 text-white"
                  : "border-[#3a3a41] bg-[#1b1b1f] text-[#e4e4e7] hover:border-[#9275ff]"
              }`}
              aria-pressed={likedByMe}
            >
              <Heart size={15} fill={likedByMe ? "#9275ff" : "none"} className={likedByMe ? "text-[#9275ff]" : ""} />
              {likedByMe ? "Liked" : "Like this world"}
            </button>
            <button
              onClick={() => go({ name: "explore", projectId: project.id, returnTo: { name: "world", slug } })}
              className="flex items-center gap-2 bg-[#9275ff] px-5 py-3 text-[13px] font-semibold text-white hover:bg-[#a78dff]"
            >
              <Play size={15} /> Explore in first person
            </button>
            {isOwner && (
              <button
                onClick={() => go({ name: "editor", projectId: project.id })}
                className="flex items-center gap-2 border border-[#3a3a41] bg-[#1b1b1f] px-4 py-3 text-[13px] text-white hover:border-white"
              >
                <Pencil size={14} /> Edit your world
              </button>
            )}
          </div>
        </div>
        {like.isError && <p className="mt-3 text-[12.5px] text-[#ff9d9d]">The like could not be saved. Please try again.</p>}
        <p className="mt-8 flex items-center gap-2 border-t border-[#26262b] pt-4 text-[12px] text-[#6b6b73]">
          <Lock size={12} /> This is a view-only copy of the published scene. Only its creator can edit it.
        </p>
      </div>
    </main>
  );
}

// ---------------------------------------------------------------------------
// Profile / settings
// ---------------------------------------------------------------------------

export function Settings({ go }: { go: (v: View) => void }) {
  const statsQuery = useQuery({
    queryKey: ["profile-stats"],
    queryFn: async () => await api.getProfileStats({}),
  });
  const projectsQuery = useQuery({
    queryKey: ["projects", ""],
    queryFn: async () => await api.listProjects({}),
  });
  const stats = statsQuery.data;
  const published = (projectsQuery.data?.projects ?? []).filter((p) => p.visibility === "public");

  return (
    <main className="mx-auto max-w-4xl px-4 py-12 sm:px-6 sm:py-14">
      <p className="font-mono text-[10.5px] tracking-[0.24em] text-[#9b9ba1]" style={monoFont}>CREATOR PROFILE</p>
      <div className="mt-4 flex items-center gap-4">
        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full border border-[#26262b] bg-[#1b1b1f]">
          <User size={24} className="text-[#9275ff]" />
        </div>
        <div>
          <h1 className="text-[32px] leading-none text-white" style={displayFont}>The <span className="italic">creator.</span></h1>
          <p className="mt-2 text-[13px] text-[#9b9ba1]">Signed in with your Muse account — projects are saved to your WORLDS studio.</p>
        </div>
      </div>

      <div className="mt-10 grid grid-cols-2 border-y border-[#26262b] sm:grid-cols-4">
        {[
          { label: "Worlds created", value: stats?.totalProjects },
          { label: "Published", value: stats?.publishedCount },
          { label: "Views received", value: stats?.viewsReceived },
          { label: "Likes received", value: stats?.likesReceived },
        ].map((s, i) => (
          <div key={s.label} className={`px-1 py-5 ${i > 0 ? "border-l border-[#26262b] pl-4" : ""}`}>
            <div className="text-[34px] leading-none text-white" style={displayFont}>
              {statsQuery.isPending ? "—" : (s.value ?? 0)}
            </div>
            <div className="mt-2 font-mono text-[10px] tracking-[0.12em] text-[#9b9ba1]" style={monoFont}>
              {s.label.toUpperCase()}
            </div>
          </div>
        ))}
      </div>
      {statsQuery.isError && <p className="mt-3 text-[13px] text-[#ff9d9d]">Stats could not be loaded.</p>}

      <h2 className="mt-12 mb-3 text-[22px] text-white" style={displayFont}>Your published worlds</h2>
      {published.length === 0 ? (
        <p className="border border-dashed border-[#2e2e34] bg-[#0e0e10] px-5 py-6 text-[13.5px] text-[#9b9ba1]">
          Nothing published yet. Open a world in the editor and choose Publish — it gets its own
          public page in the gallery.
        </p>
      ) : (
        <ul className="divide-y divide-[#26262b] border-y border-[#26262b]">
          {published.map((p) => (
            <li key={p.id} className="flex items-center justify-between gap-3 py-3.5">
              <div className="min-w-0">
                <div className="truncate text-[17px] text-white" style={displayFont}>{p.title}</div>
                <div className="font-mono text-[10.5px] text-[#6b6b73]" style={monoFont}>/world/{p.publishedSlug}</div>
              </div>
              <button
                onClick={() => p.publishedSlug && go({ name: "world", slug: p.publishedSlug })}
                className="shrink-0 border border-[#3a3a41] px-3 py-1.5 text-[12.5px] text-white hover:border-[#9275ff]"
              >
                View public page
              </button>
            </li>
          ))}
        </ul>
      )}

      <h2 className="mt-12 mb-3 text-[22px] text-white" style={displayFont}>About this studio</h2>
      <div className="space-y-2 border-t border-[#26262b] pt-5 text-[13.5px] leading-relaxed text-[#bababf]">
        <p>
          Scenes are stored as versioned JSON documents in the WORLDS database and rebuilt by the
          renderer on load — positions, rotations, scales, materials, and environment settings all
          survive a refresh.
        </p>
        <p>
          Editor shortcuts: <span style={monoFont} className="font-mono text-[#e4e4e7]">W/E/R</span> switch
          move / rotate / scale, <span style={monoFont} className="font-mono text-[#e4e4e7]">Ctrl+Z</span> undoes,{" "}
          <span style={monoFont} className="font-mono text-[#e4e4e7]">Ctrl+D</span> duplicates,{" "}
          <span style={monoFont} className="font-mono text-[#e4e4e7]">F</span> focuses the selection, and{" "}
          <span style={monoFont} className="font-mono text-[#e4e4e7]">Delete</span> removes it.
        </p>
      </div>
    </main>
  );
}
