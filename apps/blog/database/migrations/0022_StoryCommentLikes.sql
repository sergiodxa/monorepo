-- StoryCommentLikes: one row per reader who liked a comment. `voter_hash` is keyed per thread's
-- page (a chapter, or the story itself), so one lookup finds a reader's likes on it and their
-- likes cannot be linked across chapters; `ip_hash` only caps likes from one network.

CREATE TABLE "story_comment_likes" (
  "comment_id" TEXT NOT NULL REFERENCES "story_comments" ("id") ON DELETE CASCADE,
  "voter_hash" TEXT NOT NULL,
  "ip_hash" TEXT NOT NULL,
  "created_at" TEXT NOT NULL,
  PRIMARY KEY ("comment_id", "voter_hash")
);

CREATE INDEX "story_comment_likes_ip_idx" ON "story_comment_likes" ("ip_hash", "created_at");
