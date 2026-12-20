/**
 * The characters who speak or write in a story, each with colors of their own in light and
 * dark, unique within the story, and the handwriting their letters are set in.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { ModelRow } from "@sdxc/data-model";

import { createModel } from "@sdxc/data-model";
import { generateUUID } from "@sdxc/uuid/v7";

import { storyCharacters } from "~/database/schema";

export const StoryCharacters = createModel(storyCharacters, {
	generateId: generateUUID,

	methods: {
		/** A story's cast, most present first. */
		inStory(storyId: string) {
			return this.query().where({ story_id: storyId }).orderBy("position", "asc").all();
		},
	},
});

/** A character, as reads return it. */
export type StoryCharacter = ModelRow<typeof StoryCharacters>;

export default StoryCharacters;
