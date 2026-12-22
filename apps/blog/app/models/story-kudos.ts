/**
 * Kudos readers gave chapters: one row per reader and chapter, known only by a hash, so giving
 * twice counts once and taking it back removes it. Counts always come from the rows themselves.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createModel } from "@sdxc/data-model";
import { inList, sql } from "remix/data-table";

import { storyKudos } from "~/database/schema";

export const StoryKudos = createModel(storyKudos, {
	methods: {
		/** Stores the kudos in one statement; a second one from the same reader changes nothing. */
		async give(row: {
			chapter_id: string;
			voter_hash: string;
			ip_hash: string;
			created_at: string;
		}): Promise<void> {
			await this.db.exec(sql`
				insert into "story_kudos" ("chapter_id", "voter_hash", "ip_hash", "created_at")
				values (${row.chapter_id}, ${row.voter_hash}, ${row.ip_hash}, ${row.created_at})
				on conflict ("chapter_id", "voter_hash") do nothing
			`);
		},

		/** Removes the chapter's kudos stored under any of the reader's hashes. */
		async takeBack(chapterId: string, voterHashes: ReadonlyArray<string>): Promise<void> {
			if (voterHashes.length === 0) return;
			await this.query()
				.where({ chapter_id: chapterId })
				.where(inList("voter_hash", [...voterHashes]))
				.delete();
		},

		/** Whether the chapter has kudos under any of the reader's hashes. */
		async givenBy(chapterId: string, voterHashes: ReadonlyArray<string>): Promise<boolean> {
			if (voterHashes.length === 0) return false;
			let count = await this.query()
				.where({ chapter_id: chapterId })
				.where(inList("voter_hash", [...voterHashes]))
				.count();
			return count > 0;
		},

		/** Each chapter's kudos across a story of any length; a chapter with none is missing. */
		async inStory(storyId: string): Promise<Map<string, number>> {
			let result = await this.db.exec(sql`
				select "story_kudos"."chapter_id" as "chapter", count(*) as "kudos"
				from "story_kudos" join "story_chapters" on "story_chapters"."id" = "story_kudos"."chapter_id"
				where "story_chapters"."story_id" = ${storyId}
				group by "story_kudos"."chapter_id"
			`);
			let rows = (result.rows ?? []) as Array<{ chapter: string; kudos: number }>;
			return new Map(rows.map((row) => [row.chapter, Number(row.kudos)]));
		},
	},
});

export default StoryKudos;
