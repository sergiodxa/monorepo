-- StoryKudos: one row per reader who gave a chapter kudos. `voter_hash` is keyed per chapter, so
-- one reader's rows cannot be linked across chapters; `ip_hash` only caps kudos from one network.

CREATE TABLE "story_kudos" (
  "chapter_id" TEXT NOT NULL REFERENCES "story_chapters" ("id") ON DELETE CASCADE,
  "voter_hash" TEXT NOT NULL,
  "ip_hash" TEXT NOT NULL,
  "created_at" TEXT NOT NULL,
  PRIMARY KEY ("chapter_id", "voter_hash")
);

CREATE INDEX "story_kudos_ip_idx" ON "story_kudos" ("ip_hash", "created_at");
