-- StoryBlockTogether: a paragraph two characters say at the same moment names the second one,
-- and the reading page draws its words in both their colors.

ALTER TABLE "story_blocks"
  ADD COLUMN "together_character_id" TEXT REFERENCES "story_characters" ("id") ON DELETE SET NULL;
