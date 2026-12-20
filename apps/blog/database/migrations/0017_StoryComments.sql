-- StoryComments: readers' comments on stories and chapters, and the commenters' standing. A comment on a paragraph names its block and keeps a copy
-- of the text it was left on: an edit that removes the paragraph clears `block_id`, which moves
-- the comment to the chapter with its quote intact.

CREATE TABLE "story_commenters" (
  "user_id" TEXT PRIMARY KEY NOT NULL REFERENCES "users" ("id") ON DELETE CASCADE,
  "trust" TEXT NOT NULL DEFAULT 'new' CHECK ("trust" IN ('new', 'trusted')),
  "approved_count" INTEGER NOT NULL DEFAULT 0,
  "created_at" TEXT NOT NULL,
  "updated_at" TEXT NOT NULL
);

CREATE TABLE "story_comments" (
  "id" TEXT PRIMARY KEY NOT NULL,
  "subject_type" TEXT NOT NULL CHECK ("subject_type" IN ('story', 'chapter')),
  "story_id" TEXT NOT NULL REFERENCES "stories" ("id") ON DELETE CASCADE,
  "chapter_id" TEXT REFERENCES "story_chapters" ("id") ON DELETE CASCADE,
  "block_id" TEXT REFERENCES "story_blocks" ("id") ON DELETE SET NULL,
  "parent_id" TEXT REFERENCES "story_comments" ("id") ON DELETE CASCADE,
  "user_id" TEXT REFERENCES "users" ("id") ON DELETE SET NULL,
  "is_author" INTEGER NOT NULL DEFAULT 0,
  "body" TEXT NOT NULL,
  "body_hash" TEXT NOT NULL,
  "quote" TEXT,
  "status" TEXT NOT NULL CHECK ("status" IN ('pending', 'published', 'hidden', 'spam', 'deleted')),
  "review_reason" TEXT,
  "spam_score" REAL NOT NULL DEFAULT 0,
  "spam_signals" TEXT NOT NULL DEFAULT '[]',
  "ip_hash" TEXT,
  "edited_at" TEXT,
  "created_at" TEXT NOT NULL,
  "updated_at" TEXT NOT NULL,
  CHECK (("subject_type" = 'chapter') = ("chapter_id" IS NOT NULL))
);

CREATE INDEX "story_comments_chapter_idx" ON "story_comments" ("chapter_id", "status", "created_at");
CREATE INDEX "story_comments_story_idx" ON "story_comments" ("story_id", "subject_type", "status", "created_at");
CREATE INDEX "story_comments_status_idx" ON "story_comments" ("status", "created_at");
CREATE INDEX "story_comments_user_idx" ON "story_comments" ("user_id", "created_at");
CREATE INDEX "story_comments_parent_idx" ON "story_comments" ("parent_id");
CREATE INDEX "story_comments_body_hash_idx" ON "story_comments" ("body_hash", "created_at");
