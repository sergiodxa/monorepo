/**
 * Chapters: the parts of a story the author writes, each its own post read at
 * `/chapters/:slug` and federated like an article. A chapter names its story by the story
 * topic's id and its place by number, so its order never follows its publish date.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { ModelRow } from "@sdxc/data-model";

import { field } from "@sdxc/data-model";
import { fail, notNull } from "remix/data-table";

import { externalReferenceFields, placementFields } from "./placement";
import { compareByPublishedOrCreatedDesc, isPublishedAt } from "./post-values";
import { Posts } from "./posts";

/**
 * A chapter number as stored, read as a number; text that is not a positive number reads as
 * `NaN`, which sorts after every numbered chapter.
 *
 * @param stored The `chapter_number` meta.
 */
export function chapterNumberOf(stored: string): number {
	let number = Number(stored.trim());
	return stored.trim() !== "" && Number.isFinite(number) && number > 0 ? number : Number.NaN;
}

/** What narrative ordering reads from a chapter. */
export interface NumberedChapter {
	created_at: string;
	published_at: string | null;
	meta: { chapter_number: string };
}

/**
 * Chapters in narrative order: by number, a fractional number (an interlude, 2.5) between its
 * neighbours, unnumbered last, ties by publish date oldest first.
 */
export function byChapterNumber(a: NumberedChapter, b: NumberedChapter): number {
	let left = chapterNumberOf(a.meta.chapter_number);
	let right = chapterNumberOf(b.meta.chapter_number);
	if (Number.isNaN(left) !== Number.isNaN(right)) return Number.isNaN(left) ? 1 : -1;
	if (!Number.isNaN(left) && left !== right) return left - right;
	return -compareByPublishedOrCreatedDesc(a, b);
}

export const Chapters = Posts.extend("chapter", {
	meta: {
		slug: field.text().required().default(""),
		title: field.text().required().default(""),
		content: field.text().required().default(""),
		/** The id of the story topic the chapter belongs to. */
		story_id: field.text().required().default(""),
		/** Its place in the story, as text: a whole number, or a decimal for an interlude. */
		chapter_number: field.text().required().default(""),
		/** A note to the reader shown before the chapter, such as content warnings. */
		author_note: field.text(),
		...placementFields(),
		...externalReferenceFields(),
	},

	methods: {
		/** Live chapters newest first by creation, previews left out unless asked for. */
		async findAll(options?: { includePreview?: boolean }) {
			let rows = await this.newest().all();
			return options?.includePreview ? rows : rows.filter((row) => isPublishedAt(row.published_at));
		},

		/** The deleted chapter that had `slug`, which its permalink answers 410 Gone for. */
		findTombstone(slug: string) {
			return this.unscoped().where(notNull("deleted_at")).whereMeta("slug", slug).first();
		},

		findBySlug(slug: string) {
			return this.whereMeta("slug", slug).first();
		},

		/**
		 * A story's live chapters in narrative order, previews left out unless asked for, so
		 * the table of contents and previous/next links agree.
		 *
		 * @param storyId The story topic's id.
		 */
		async findForStory(
			storyId: string,
			options?: { includePreview?: boolean },
		): Promise<Array<ChapterRow>> {
			let rows = await this.whereMeta("story_id", storyId).all();
			let visible = options?.includePreview
				? rows
				: rows.filter((row) => isPublishedAt(row.published_at));
			return visible.sort(byChapterNumber);
		},
	},

	callbacks: {
		/**
		 * A chapter belongs to a story topic that exists, carries a positive number, and takes
		 * a slug and a number no other live chapter holds; EAV metadata guarantees none of it.
		 */
		async validate(values, ctx) {
			let meta = values.meta;
			if (meta === undefined) return;
			if (typeof meta.chapter_number === "string") {
				if (Number.isNaN(chapterNumberOf(meta.chapter_number))) {
					return fail("Number the chapter with a positive number, such as 3 or 3.5.", [
						"meta",
						"chapter_number",
					]);
				}
			}
			if (typeof meta.story_id === "string") {
				let story = await ctx.models.topics.find(meta.story_id);
				if (story === null || story.type !== "story") {
					return fail("Pick the story this chapter belongs to.", ["meta", "story_id"]);
				}
			}
		},
	},
});

/**
 * A chapter row as story reads return it, written out because a method of the model cannot
 * name the model's own row type.
 */
export interface ChapterRow extends NumberedChapter {
	id: string;
	type: string;
	author_id: string;
	updated_at: string;
	deleted_at: string | null;
	meta: { slug: string; title: string; content: string; story_id: string; chapter_number: string };
}

/** A chapter, as reads return it. */
export type Chapter = ModelRow<typeof Chapters>;

export default Chapters;
