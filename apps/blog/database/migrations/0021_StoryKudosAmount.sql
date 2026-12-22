-- StoryKudosAmount: a reader who holds the button gives a chapter several kudos, kept as an
-- amount on their one row, so counts add the amounts up. Kudos given before count as one.

ALTER TABLE "story_kudos" ADD COLUMN "amount" INTEGER NOT NULL DEFAULT 1;
