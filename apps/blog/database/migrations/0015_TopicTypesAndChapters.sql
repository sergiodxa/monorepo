-- Migration number: 0015 	 2026-11-30T12:00:00.000Z

-- A topic's type picks how its page renders it: a plain topic, a notebook, a story, a project
-- or a series. Every existing topic reads as a plain topic through the default, so no row is
-- rewritten.
ALTER TABLE "topics" ADD COLUMN "type" TEXT NOT NULL DEFAULT 'topic';

-- Open-ended attributes of a specialized topic (a notebook's color, a story's synopsis, a
-- project's repository), shaped like `post_meta` and removed with their topic.
CREATE TABLE "topic_meta" (
  "id" TEXT PRIMARY KEY NOT NULL,
  "topic_id" TEXT NOT NULL REFERENCES "topics" ("id") ON DELETE CASCADE,
  "key" TEXT NOT NULL,
  "value" TEXT NOT NULL,
  "created_at" TEXT NOT NULL,
  "updated_at" TEXT NOT NULL
);

CREATE INDEX "idx_topic_meta_topic_id_key" ON "topic_meta" ("topic_id", "key");
CREATE INDEX "idx_topic_meta_key_value" ON "topic_meta" ("key", "value");

-- The kind topic of story chapters, listed at `/chapters` with its own feeds. Its slug is the
-- kind registry's `topic` for chapters, and its query the kind's own name.
INSERT INTO "topics" ("id", "slug", "title", "description", "query", "created_at", "updated_at")
VALUES
  ('019a1a00-0000-7000-8000-000000000008', 'chapters', 'Chapters', 'Chapters of the stories I write.', 'kind:chapter', '2026-11-30T12:00:00.000Z', '2026-11-30T12:00:00.000Z');
