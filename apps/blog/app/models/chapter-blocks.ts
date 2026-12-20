/**
 * The blocks a chapter's text is made of, in order. A block's id stays the paragraph's address
 * for comments and reading progress, so writes replace a chapter's blocks only while it has
 * none of either.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { ModelRow } from "@sdxc/data-model";

import { createModel } from "@sdxc/data-model";
import { generateUUID } from "@sdxc/uuid/v7";

import { chapterBlocks } from "~/database/schema";

export const ChapterBlocks = createModel(chapterBlocks, {
	generateId: generateUUID,

	methods: {
		/** A chapter's blocks in reading order. */
		inChapter(chapterId: string) {
			return this.query().where({ chapter_id: chapterId }).orderBy("position", "asc").all();
		},
	},
});

/** A block, as reads return it. */
export type ChapterBlock = ModelRow<typeof ChapterBlocks>;

export default ChapterBlocks;
