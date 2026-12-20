/**
 * A story's chapters. A reader sees a chapter once it is published and its date has come, so a
 * scheduled chapter stays hidden until then and drafts never leave the CMS.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { ModelRow } from "@sdxc/data-model";

import { createModel } from "@sdxc/data-model";
import { generateUUID } from "@sdxc/uuid/v7";
import { gt, lte } from "remix/data-table";

import { chapters } from "~/database/schema";

export const Chapters = createModel(chapters, {
	generateId: generateUUID,
	optional: ["note_before", "note_after", "word_count", "status"],

	scopes: {
		/** Chapters a reader can open now, in reading order. */
		readable: (query, storyId: string, now: string) =>
			query
				.where({ story_id: storyId, status: "published" })
				.where(lte("published_at", now))
				.orderBy("number", "asc"),
	},

	methods: {
		/** Every chapter of a story, draft or not, in reading order. */
		inStory(storyId: string) {
			return this.query().where({ story_id: storyId }).orderBy("number", "asc").all();
		},

		/**
		 * When a story's next scheduled chapter comes out, or `null` when none is waiting; pages
		 * are cached only until then, so the chapter appears on time.
		 */
		async nextRelease(storyId: string, now: string): Promise<string | null> {
			let next = await this.query()
				.where({ story_id: storyId, status: "published" })
				.where(gt("published_at", now))
				.orderBy("published_at", "asc")
				.first();
			return next?.published_at ?? null;
		},

		/** Whether a story has any chapter at all, draft or not. */
		async existIn(storyId: string): Promise<boolean> {
			return (await this.query().where({ story_id: storyId }).first()) !== null;
		},

		/**
		 * Publishes a story's drafts up to and including chapter `through`, dated `at`, in one
		 * statement; chapters already published keep their dates.
		 *
		 * @returns How many chapters it published.
		 */
		async publishThrough(storyId: string, through: number, at: string): Promise<number> {
			let drafts = await this.query()
				.where({ story_id: storyId, status: "draft" })
				.where(lte("number", through))
				.all();
			if (drafts.length === 0) return 0;
			await this.query()
				.where({ story_id: storyId, status: "draft" })
				.where(lte("number", through))
				.update({ status: "published", published_at: at });
			return drafts.length;
		},
	},
});

/** A chapter, as reads return it. */
export type Chapter = ModelRow<typeof Chapters>;

export default Chapters;
