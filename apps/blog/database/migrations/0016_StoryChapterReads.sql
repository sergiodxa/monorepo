-- StoryChapterReads: how many readers reached the end of each chapter, one count per browser.
-- A row of its own per chapter keeps readers' counting off the chapter rows the CMS edits.

CREATE TABLE "story_chapter_reads" (
  "chapter_id" TEXT PRIMARY KEY NOT NULL REFERENCES "story_chapters" ("id") ON DELETE CASCADE,
  "reads" INTEGER NOT NULL DEFAULT 0
);
