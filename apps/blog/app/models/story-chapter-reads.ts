/**
 * Anonymous read counts: one number per chapter, raised when a reader reaches its end. Nothing
 * about the reader is stored; the browser counts each chapter once on its own side.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createModel } from "@sdxc/data-model";
import { inList, sql } from "remix/data-table";

import { readInBatches } from "~/app/models/batches";
import { storyChapterReads } from "~/database/schema";

export const StoryChapterReads = createModel(storyChapterReads, {
	methods: {
		/**
		 * Adds one read to a chapter in a single statement, so readers finishing at the same moment
		 * each count.
		 */
		async record(chapterId: string): Promise<void> {
			await this.db.exec(sql`
				insert into "story_chapter_reads" ("chapter_id", "reads") values (${chapterId}, 1)
				on conflict ("chapter_id") do update set "reads" = "reads" + 1
			`);
		},

		/** Each chapter's reads, with a chapter nobody has finished yet missing from the map. */
		async of(chapterIds: ReadonlyArray<string>): Promise<Map<string, number>> {
			let rows = await readInBatches(chapterIds, (ids) =>
				this.query().where(inList("chapter_id", ids)).all(),
			);
			return new Map(rows.map((row) => [row.chapter_id, row.reads]));
		},
	},
});

export default StoryChapterReads;
