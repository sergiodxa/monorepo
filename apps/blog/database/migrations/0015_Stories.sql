-- Migration number: 0015 	 2026-12-17T12:00:00.000Z

-- Serialized fiction. A story holds parts ("First Year"), a part holds numbered chapters, and a
-- chapter's text is its blocks in order: one row per paragraph, scene break, letter, note,
-- article or sign, so a paragraph keeps an id that comments and reading progress point at.
CREATE TABLE "stories" (
  "id" TEXT PRIMARY KEY NOT NULL,
  "slug" TEXT NOT NULL,
  "title" TEXT NOT NULL,
  "summary" TEXT NOT NULL DEFAULT '',
  "fandom" TEXT NOT NULL DEFAULT '',
  "rating" TEXT NOT NULL DEFAULT 'teen',
  "warnings" TEXT NOT NULL DEFAULT '[]',
  "characters" TEXT NOT NULL DEFAULT '[]',
  "relationships" TEXT NOT NULL DEFAULT '[]',
  "tags" TEXT NOT NULL DEFAULT '[]',
  "status" TEXT NOT NULL DEFAULT 'ongoing',
  "cover_id" TEXT,
  "language" TEXT NOT NULL DEFAULT 'en',
  "external_url" TEXT,
  "comments" TEXT NOT NULL DEFAULT 'open',
  "published_at" TEXT,
  "created_at" TEXT NOT NULL,
  "updated_at" TEXT NOT NULL
);

CREATE UNIQUE INDEX "stories_slug" ON "stories" ("slug");

CREATE TABLE "story_parts" (
  "id" TEXT PRIMARY KEY NOT NULL,
  "story_id" TEXT NOT NULL REFERENCES "stories" ("id") ON DELETE CASCADE,
  "position" INTEGER NOT NULL,
  "title" TEXT NOT NULL
);

CREATE UNIQUE INDEX "story_parts_position" ON "story_parts" ("story_id", "position");

CREATE TABLE "story_chapters" (
  "id" TEXT PRIMARY KEY NOT NULL,
  "story_id" TEXT NOT NULL REFERENCES "stories" ("id") ON DELETE CASCADE,
  "part_id" TEXT REFERENCES "story_parts" ("id") ON DELETE SET NULL,
  "number" INTEGER NOT NULL,
  "slug" TEXT NOT NULL,
  "title" TEXT NOT NULL,
  "note_before" TEXT NOT NULL DEFAULT '',
  "note_after" TEXT NOT NULL DEFAULT '',
  "image_id" TEXT,
  "word_count" INTEGER NOT NULL DEFAULT 0,
  "status" TEXT NOT NULL DEFAULT 'draft',
  "published_at" TEXT,
  "created_at" TEXT NOT NULL,
  "updated_at" TEXT NOT NULL
);

CREATE UNIQUE INDEX "story_chapters_number" ON "story_chapters" ("story_id", "number");
CREATE INDEX "story_chapters_published" ON "story_chapters" ("story_id", "status", "number");

-- A character who speaks or writes. Each one's colors are unique within the story, so two
-- speakers never share a color anywhere in it. A character the import finds for the first time
-- has no `reviewed_at` until the author writes their profile, which the CMS asks for.
CREATE TABLE "story_characters" (
  "id" TEXT PRIMARY KEY NOT NULL,
  "story_id" TEXT NOT NULL REFERENCES "stories" ("id") ON DELETE CASCADE,
  "slug" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "tagline" TEXT NOT NULL DEFAULT '',
  "bio" TEXT NOT NULL DEFAULT '',
  "color_light" TEXT NOT NULL,
  "color_dark" TEXT NOT NULL,
  "hand" TEXT,
  "position" INTEGER NOT NULL,
  "reviewed_at" TEXT
);

CREATE UNIQUE INDEX "story_characters_slug" ON "story_characters" ("story_id", "slug");
CREATE UNIQUE INDEX "story_characters_light" ON "story_characters" ("story_id", "color_light");
CREATE UNIQUE INDEX "story_characters_dark" ON "story_characters" ("story_id", "color_dark");

-- `markdown` is the block's text without its marker; `label` holds an article's paper or a
-- decree's number.
CREATE TABLE "story_blocks" (
  "id" TEXT PRIMARY KEY NOT NULL,
  "chapter_id" TEXT NOT NULL REFERENCES "story_chapters" ("id") ON DELETE CASCADE,
  "position" INTEGER NOT NULL,
  "kind" TEXT NOT NULL,
  "character_id" TEXT REFERENCES "story_characters" ("id") ON DELETE SET NULL,
  "label" TEXT,
  "markdown" TEXT NOT NULL,
  "text_hash" TEXT NOT NULL
);

CREATE UNIQUE INDEX "story_blocks_position" ON "story_blocks" ("chapter_id", "position");

CREATE TABLE "story_images" (
  "id" TEXT PRIMARY KEY NOT NULL,
  "story_id" TEXT NOT NULL REFERENCES "stories" ("id") ON DELETE CASCADE,
  "key" TEXT NOT NULL,
  "width" INTEGER NOT NULL,
  "height" INTEGER NOT NULL,
  "alt" TEXT NOT NULL DEFAULT '',
  "credit" TEXT,
  "created_at" TEXT NOT NULL
);
