// WORLDS server actions. Projects are scoped to the platform-verified viewer:
// every read/write checks ownership server-side, public worlds are readable by
// anyone, and only the owner can mutate a project or its publication state.

import { defineAction, z, type ActionsModule, type Ctx } from "@hatch/space-sdk";
import { and, desc, eq } from "drizzle-orm";
import * as schema from "./schema";
import { sceneDocSchema, type SceneDoc } from "./sceneSchema";

function viewerKey(ctx: Ctx): string {
  const v = ctx.viewer;
  if (!v) return "owner";
  if (v.source === "local") return v.userId;
  if (v.source === "peer") return v.museId;
  return `share:${v.shareId}`;
}

function newId(): string {
  return crypto.randomUUID();
}

function slugify(title: string): string {
  const base = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
  return base || "world";
}

const projectSummary = z.object({
  id: z.string(),
  title: z.string(),
  description: z.string(),
  templateSlug: z.string().nullable(),
  thumbnail: z.string().nullable(),
  visibility: z.enum(["private", "public"]),
  publishedSlug: z.string().nullable(),
  publishedAt: z.string().nullable(),
  createdAt: z.string(),
  updatedAt: z.string(),
  objectCount: z.number(),
});

type ProjectSummary = z.infer<typeof projectSummary>;

function countObjects(sceneJson: string): number {
  try {
    const parsed = JSON.parse(sceneJson) as { objects?: unknown[] };
    return Array.isArray(parsed.objects) ? parsed.objects.length : 0;
  } catch {
    return 0;
  }
}

function toSummary(row: typeof schema.projects.$inferSelect): ProjectSummary {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    templateSlug: row.templateSlug,
    thumbnail: row.thumbnail,
    visibility: row.visibility,
    publishedSlug: row.publishedSlug,
    publishedAt: row.publishedAt ? row.publishedAt.toISOString() : null,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
    objectCount: countObjects(row.sceneJson),
  };
}

async function loadOwnedProject(ctx: Ctx, id: string) {
  const db = ctx.db<typeof schema>();
  const rows = await db
    .select()
    .from(schema.projects)
    .where(and(eq(schema.projects.id, id), eq(schema.projects.ownerId, viewerKey(ctx))))
    .limit(1);
  return rows[0] ?? null;
}

async function likeAndViewCounts(ctx: Ctx, projectIds: string[]) {
  const db = ctx.db<typeof schema>();
  const likes = new Map<string, number>();
  const views = new Map<string, number>();
  if (projectIds.length === 0) return { likes, views };
  const likeRows = await db.select().from(schema.worldLikes);
  for (const r of likeRows) {
    if (projectIds.includes(r.projectId)) likes.set(r.projectId, (likes.get(r.projectId) ?? 0) + 1);
  }
  const viewRows = await db.select().from(schema.worldViews);
  for (const r of viewRows) {
    if (projectIds.includes(r.projectId)) views.set(r.projectId, (views.get(r.projectId) ?? 0) + 1);
  }
  return { likes, views };
}

const okResponse = z.object({ ok: z.literal(true) });

export const Actions = {
  listProjects: defineAction({
    description: "Lists the current creator's world projects, most recently edited first.",
    request: z.object({
      search: z.string().max(120).optional(),
    }),
    response: z.object({ projects: z.array(projectSummary) }),
    async handler(ctx, args): Promise<{ projects: ProjectSummary[] }> {
      const db = ctx.db<typeof schema>();
      const rows = await db
        .select()
        .from(schema.projects)
        .where(eq(schema.projects.ownerId, viewerKey(ctx)))
        .orderBy(desc(schema.projects.updatedAt));
      let summaries = rows.map(toSummary);
      const q = args.search?.trim().toLowerCase();
      if (q) {
        summaries = summaries.filter(
          (p) => p.title.toLowerCase().includes(q) || p.description.toLowerCase().includes(q),
        );
      }
      return { projects: summaries };
    },
  }),

  getProject: defineAction({
    description: "Loads one project with its full scene document. Owners can load their own projects; anyone can load a public one.",
    request: z.object({ id: z.string().min(1).max(64) }),
    response: z.object({
      project: projectSummary,
      scene: sceneDocSchema,
      isOwner: z.boolean(),
    }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const rows = await db
        .select()
        .from(schema.projects)
        .where(eq(schema.projects.id, args.id))
        .limit(1);
      const row = rows[0];
      if (!row) throw new Error("Project not found.");
      const isOwner = row.ownerId === viewerKey(ctx);
      if (!isOwner && row.visibility !== "public") throw new Error("Project not found.");
      const scene = sceneDocSchema.parse(JSON.parse(row.sceneJson)) as SceneDoc;
      return { project: toSummary(row), scene, isOwner };
    },
  }),

  createProject: defineAction({
    description: "Creates a new world project from an initial scene document (blank or template-derived).",
    request: z.object({
      title: z.string().trim().min(1).max(120),
      description: z.string().max(500).default(""),
      templateSlug: z.string().max(40).nullable().default(null),
      scene: sceneDocSchema,
    }),
    response: z.object({ id: z.string() }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const id = newId();
      const now = new Date();
      await db.insert(schema.projects).values({
        id,
        ownerId: viewerKey(ctx),
        title: args.title,
        description: args.description,
        templateSlug: args.templateSlug,
        sceneJson: JSON.stringify(args.scene),
        visibility: "private",
        createdAt: now,
        updatedAt: now,
      });
      ctx.invalidateQueries();
      return { id };
    },
  }),

  saveScene: defineAction({
    description: "Saves a project's scene document and optional viewport thumbnail. Owner only.",
    request: z.object({
      id: z.string().min(1).max(64),
      scene: sceneDocSchema,
      thumbnail: z.string().max(600_000).nullable().optional(),
    }),
    response: okResponse,
    async handler(ctx, args): Promise<z.infer<typeof okResponse>> {
      const existing = await loadOwnedProject(ctx, args.id);
      if (!existing) throw new Error("Project not found.");
      const db = ctx.db<typeof schema>();
      await db
        .update(schema.projects)
        .set({
          sceneJson: JSON.stringify(args.scene),
          ...(args.thumbnail !== undefined ? { thumbnail: args.thumbnail } : {}),
          updatedAt: new Date(),
        })
        .where(eq(schema.projects.id, args.id));
      ctx.invalidateQueries();
      return { ok: true as const };
    },
  }),

  updateProjectMeta: defineAction({
    description: "Renames a project and/or updates its description. Owner only.",
    request: z.object({
      id: z.string().min(1).max(64),
      title: z.string().trim().min(1).max(120),
      description: z.string().max(500),
    }),
    response: okResponse,
    async handler(ctx, args): Promise<z.infer<typeof okResponse>> {
      const existing = await loadOwnedProject(ctx, args.id);
      if (!existing) throw new Error("Project not found.");
      const db = ctx.db<typeof schema>();
      await db
        .update(schema.projects)
        .set({ title: args.title, description: args.description, updatedAt: new Date() })
        .where(eq(schema.projects.id, args.id));
      ctx.invalidateQueries();
      return { ok: true as const };
    },
  }),

  duplicateProject: defineAction({
    description: "Duplicates one of the creator's projects, including its full scene. The copy starts private.",
    request: z.object({ id: z.string().min(1).max(64) }),
    response: z.object({ id: z.string() }),
    async handler(ctx, args) {
      const source = await loadOwnedProject(ctx, args.id);
      if (!source) throw new Error("Project not found.");
      const db = ctx.db<typeof schema>();
      const id = newId();
      const now = new Date();
      await db.insert(schema.projects).values({
        id,
        ownerId: source.ownerId,
        title: `${source.title} copy`.slice(0, 120),
        description: source.description,
        templateSlug: source.templateSlug,
        sceneJson: source.sceneJson,
        thumbnail: source.thumbnail,
        visibility: "private",
        createdAt: now,
        updatedAt: now,
      });
      ctx.invalidateQueries();
      return { id };
    },
  }),

  deleteProject: defineAction({
    description: "Permanently deletes one of the creator's projects, its likes and its view records. Owner only.",
    request: z.object({ id: z.string().min(1).max(64) }),
    response: okResponse,
    async handler(ctx, args): Promise<z.infer<typeof okResponse>> {
      const existing = await loadOwnedProject(ctx, args.id);
      if (!existing) throw new Error("Project not found.");
      const db = ctx.db<typeof schema>();
      await db.delete(schema.projects).where(eq(schema.projects.id, args.id));
      ctx.invalidateQueries();
      return { ok: true as const };
    },
  }),

  publishProject: defineAction({
    description: "Publishes a project to the public gallery under a unique slug. Owner only.",
    request: z.object({ id: z.string().min(1).max(64) }),
    response: z.object({ slug: z.string() }),
    async handler(ctx, args) {
      const existing = await loadOwnedProject(ctx, args.id);
      if (!existing) throw new Error("Project not found.");
      const db = ctx.db<typeof schema>();
      const slug = existing.publishedSlug ?? `${slugify(existing.title)}-${existing.id.slice(0, 6)}`;
      await db
        .update(schema.projects)
        .set({
          visibility: "public",
          publishedSlug: slug,
          publishedAt: existing.publishedAt ?? new Date(),
          updatedAt: new Date(),
        })
        .where(eq(schema.projects.id, args.id));
      ctx.invalidateQueries();
      return { slug };
    },
  }),

  unpublishProject: defineAction({
    description: "Removes a project from the public gallery. Owner only.",
    request: z.object({ id: z.string().min(1).max(64) }),
    response: okResponse,
    async handler(ctx, args): Promise<z.infer<typeof okResponse>> {
      const existing = await loadOwnedProject(ctx, args.id);
      if (!existing) throw new Error("Project not found.");
      const db = ctx.db<typeof schema>();
      await db
        .update(schema.projects)
        .set({ visibility: "private", publishedSlug: null, publishedAt: null, updatedAt: new Date() })
        .where(eq(schema.projects.id, args.id));
      ctx.invalidateQueries();
      return { ok: true as const };
    },
  }),

  listWorlds: defineAction({
    description: "Lists published public worlds for the gallery, with real like and view counts.",
    request: z.object({
      search: z.string().max(120).optional(),
    }),
    response: z.object({
      worlds: z.array(
        projectSummary.extend({
          likeCount: z.number(),
          viewCount: z.number(),
          likedByMe: z.boolean(),
          isMine: z.boolean(),
        }),
      ),
    }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const me = viewerKey(ctx);
      const rows = await db
        .select()
        .from(schema.projects)
        .where(eq(schema.projects.visibility, "public"))
        .orderBy(desc(schema.projects.publishedAt));
      const ids = rows.map((r) => r.id);
      const { likes, views } = await likeAndViewCounts(ctx, ids);
      const myLikes = await db
        .select()
        .from(schema.worldLikes)
        .where(eq(schema.worldLikes.viewerKey, me));
      const myLiked = new Set(myLikes.map((l) => l.projectId));
      let worlds = rows.map((r) => ({
        ...toSummary(r),
        likeCount: likes.get(r.id) ?? 0,
        viewCount: views.get(r.id) ?? 0,
        likedByMe: myLiked.has(r.id),
        isMine: r.ownerId === me,
      }));
      const q = args.search?.trim().toLowerCase();
      if (q) {
        worlds = worlds.filter(
          (w) => w.title.toLowerCase().includes(q) || w.description.toLowerCase().includes(q),
        );
      }
      return { worlds };
    },
  }),

  getWorld: defineAction({
    description: "Loads a published world by slug for view-only display and records a view (the owner's own opens are not counted).",
    request: z.object({ slug: z.string().min(1).max(80) }),
    response: z.object({
      project: projectSummary,
      scene: sceneDocSchema,
      likeCount: z.number(),
      viewCount: z.number(),
      likedByMe: z.boolean(),
      isOwner: z.boolean(),
    }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const me = viewerKey(ctx);
      const rows = await db
        .select()
        .from(schema.projects)
        .where(
          and(eq(schema.projects.publishedSlug, args.slug), eq(schema.projects.visibility, "public")),
        )
        .limit(1);
      const row = rows[0];
      if (!row) throw new Error("World not found.");
      const isOwner = row.ownerId === me;
      if (!isOwner) {
        await db.insert(schema.worldViews).values({ projectId: row.id, viewedAt: new Date() });
      }
      const { likes, views } = await likeAndViewCounts(ctx, [row.id]);
      const myLike = await db
        .select()
        .from(schema.worldLikes)
        .where(and(eq(schema.worldLikes.projectId, row.id), eq(schema.worldLikes.viewerKey, me)))
        .limit(1);
      const scene = sceneDocSchema.parse(JSON.parse(row.sceneJson)) as SceneDoc;
      return {
        project: toSummary(row),
        scene,
        likeCount: likes.get(row.id) ?? 0,
        viewCount: views.get(row.id) ?? 0,
        likedByMe: myLike.length > 0,
        isOwner,
      };
    },
  }),

  toggleLike: defineAction({
    description: "Likes or unlikes a published world. Returns the new state and total like count.",
    request: z.object({ projectId: z.string().min(1).max(64) }),
    response: z.object({ liked: z.boolean(), likeCount: z.number() }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const me = viewerKey(ctx);
      const rows = await db
        .select()
        .from(schema.projects)
        .where(
          and(eq(schema.projects.id, args.projectId), eq(schema.projects.visibility, "public")),
        )
        .limit(1);
      if (!rows[0]) throw new Error("World not found.");
      const existing = await db
        .select()
        .from(schema.worldLikes)
        .where(
          and(eq(schema.worldLikes.projectId, args.projectId), eq(schema.worldLikes.viewerKey, me)),
        )
        .limit(1);
      let liked: boolean;
      if (existing[0]) {
        await db.delete(schema.worldLikes).where(eq(schema.worldLikes.id, existing[0].id));
        liked = false;
      } else {
        await db.insert(schema.worldLikes).values({ projectId: args.projectId, viewerKey: me });
        liked = true;
      }
      const { likes } = await likeAndViewCounts(ctx, [args.projectId]);
      ctx.invalidateQueries();
      return { liked, likeCount: likes.get(args.projectId) ?? 0 };
    },
  }),

  getProfileStats: defineAction({
    description: "Returns the creator's real totals: project count, published count, likes and views received.",
    request: z.object({}),
    response: z.object({
      totalProjects: z.number(),
      publishedCount: z.number(),
      likesReceived: z.number(),
      viewsReceived: z.number(),
    }),
    async handler(ctx) {
      const db = ctx.db<typeof schema>();
      const me = viewerKey(ctx);
      const rows = await db
        .select()
        .from(schema.projects)
        .where(eq(schema.projects.ownerId, me));
      const ids = rows.map((r) => r.id);
      const { likes, views } = await likeAndViewCounts(ctx, ids);
      let likesReceived = 0;
      let viewsReceived = 0;
      for (const id of ids) {
        likesReceived += likes.get(id) ?? 0;
        viewsReceived += views.get(id) ?? 0;
      }
      return {
        totalProjects: rows.length,
        publishedCount: rows.filter((r) => r.visibility === "public").length,
        likesReceived,
        viewsReceived,
      };
    },
  }),
} satisfies ActionsModule;
