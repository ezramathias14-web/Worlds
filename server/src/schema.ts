// WORLDS data model.
//
// Projects are owned by the platform-verified viewer (single-creator scope:
// the runtime binds every action call to the signed-in user, and project
// reads/writes are scoped server-side to that identity). A project's full
// scene lives as a versioned JSON document in `scene_json`; publishing flips
// visibility and assigns a unique slug. Likes and views are real rows written
// only by explicit user actions / world opens — never seeded.

import { integer, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";

export const projects = sqliteTable("projects", {
  id: text("id").primaryKey(),
  ownerId: text("owner_id").notNull(),
  title: text("title").notNull(),
  description: text("description").notNull().default(""),
  templateSlug: text("template_slug"),
  sceneJson: text("scene_json").notNull(),
  thumbnail: text("thumbnail"),
  visibility: text("visibility", { enum: ["private", "public"] })
    .notNull()
    .default("private"),
  publishedSlug: text("published_slug"),
  publishedAt: integer("published_at", { mode: "timestamp_ms" }),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});

export const worldLikes = sqliteTable(
  "world_likes",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    projectId: text("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    viewerKey: text("viewer_key").notNull(),
    createdAt: integer("created_at", { mode: "timestamp_ms" })
      .notNull()
      .$defaultFn(() => new Date()),
  },
  (t) => [uniqueIndex("world_likes_project_viewer").on(t.projectId, t.viewerKey)],
);

export const worldViews = sqliteTable("world_views", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  projectId: text("project_id")
    .notNull()
    .references(() => projects.id, { onDelete: "cascade" }),
  viewedAt: integer("viewed_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});
