-- StoryCharacterImage: a character's optional profile picture, shown on their card and on the
-- story's characters page; removing the image leaves the character without one.
ALTER TABLE "story_characters" ADD COLUMN "image_id" TEXT REFERENCES "story_images" ("id") ON DELETE SET NULL;
