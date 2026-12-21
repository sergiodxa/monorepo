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
import { sql } from "remix/data-table";

import { storyCharacters } from "~/database/schema";

export const StoryCharacters = createModel(storyCharacters, {
	generateId: generateUUID,

	methods: {
		/** A story's cast, most present first. */
		inStory(storyId: string) {
			return this.query().where({ story_id: storyId }).orderBy("position", "asc").all();
		},

		/**
		 * The number of the first chapter out by `now` where each character speaks or writes,
		 * alone or with another; a character with no line out yet is absent from the map.
		 */
		async firstChapters(storyId: string, now: string): Promise<Map<string, number>> {
			let result = await this.db.exec(sql`
				select "voice", min("number") as "first"
				from (
					select "story_blocks"."character_id" as "voice", "story_chapters"."number" as "number"
					from "story_blocks" join "story_chapters" on "story_chapters"."id" = "story_blocks"."chapter_id"
					where "story_chapters"."story_id" = ${storyId} and "story_chapters"."status" = 'published'
						and "story_chapters"."published_at" <= ${now} and "story_blocks"."character_id" is not null
					union all
					select "story_blocks"."together_character_id", "story_chapters"."number"
					from "story_blocks" join "story_chapters" on "story_chapters"."id" = "story_blocks"."chapter_id"
					where "story_chapters"."story_id" = ${storyId} and "story_chapters"."status" = 'published'
						and "story_chapters"."published_at" <= ${now} and "story_blocks"."together_character_id" is not null
				)
				group by "voice"
			`);
			let rows = (result.rows ?? []) as Array<{ voice: string; first: number }>;
			return new Map(rows.map((row) => [row.voice, Number(row.first)]));
		},
	},
});

/** A character, as reads return it. */
export type StoryCharacter = ModelRow<typeof StoryCharacters>;

export default StoryCharacters;
