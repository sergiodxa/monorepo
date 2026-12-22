-- StoryReplyEmails: whether a commenter wants an email when someone replies to them, on until
-- they turn it off, and when the email about a reply was sent, so approving it again sends none.

ALTER TABLE "story_commenters" ADD COLUMN "reply_emails" INTEGER NOT NULL DEFAULT 1;
ALTER TABLE "story_comments" ADD COLUMN "reply_emailed_at" TEXT;
