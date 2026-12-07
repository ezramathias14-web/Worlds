DROP TABLE IF EXISTS entries;
--> statement-breakpoint
CREATE TABLE projects (
  id TEXT PRIMARY KEY,
  owner_id TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  template_slug TEXT,
  scene_json TEXT NOT NULL,
  thumbnail TEXT,
  visibility TEXT NOT NULL DEFAULT 'private',
  published_slug TEXT,
  published_at INTEGER,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX projects_published_slug ON projects (published_slug) WHERE published_slug IS NOT NULL;
--> statement-breakpoint
CREATE INDEX projects_owner_updated ON projects (owner_id, updated_at);
--> statement-breakpoint
CREATE TABLE world_likes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  viewer_key TEXT NOT NULL,
  created_at INTEGER NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX world_likes_project_viewer ON world_likes (project_id, viewer_key);
--> statement-breakpoint
CREATE TABLE world_views (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  viewed_at INTEGER NOT NULL
);
--> statement-breakpoint
CREATE INDEX world_views_project ON world_views (project_id);
