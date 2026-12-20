/**
 * A story's parts, such as its school years: named runs of chapters in reading order, which
 * the story page groups its chapter list by.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { ModelRow } from "@sdxc/data-model";

import { createModel } from "@sdxc/data-model";
import { generateUUID } from "@sdxc/uuid/v7";

import { storyParts } from "~/database/schema";

export const StoryParts = createModel(storyParts, {
	generateId: generateUUID,

	methods: {
		/** A story's parts in reading order. */
		inStory(storyId: string) {
			return this.query().where({ story_id: storyId }).orderBy("position", "asc").all();
		},
	},
});

/** A part, as reads return it. */
export type StoryPart = ModelRow<typeof StoryParts>;

export default StoryParts;
