/**
 * Kudos readers gave chapters: one row per reader and chapter, known only by a hash, with how
 * many they gave. Counts always add up the rows themselves, so taking kudos back removes them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createModel } from "@sdxc/data-model";
import { inList, sql } from "remix/data-table";

import { storyKudos } from "~/database/schema";

export const StoryKudos = createModel(storyKudos, {
	methods: {
		/** Raises the reader's kudos to `amount` in one statement; sent again, it changes nothing. */
		async give(row: {
			chapter_id: string;
			voter_hash: string;
			ip_hash: string;
			created_at: string;
			amount: number;
		}): Promise<void> {
			await this.db.exec(sql`
				insert into "story_kudos" ("chapter_id", "voter_hash", "ip_hash", "created_at", "amount")
				values (${row.chapter_id}, ${row.voter_hash}, ${row.ip_hash}, ${row.created_at}, ${row.amount})
				on conflict ("chapter_id", "voter_hash")
				do update set "amount" = max("amount", excluded."amount")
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

		/** The chapter's rows stored under any of the reader's hashes. */
		async givenBy(chapterId: string, voterHashes: ReadonlyArray<string>) {
			if (voterHashes.length === 0) return [];
			return await this.query()
				.where({ chapter_id: chapterId })
				.where(inList("voter_hash", [...voterHashes]))
				.all();
		},

		/** All the kudos a chapter has, from every reader. */
		async onChapter(chapterId: string): Promise<number> {
			let result = await this.db.exec(sql`
				select coalesce(sum("amount"), 0) as "kudos"
				from "story_kudos" where "chapter_id" = ${chapterId}
			`);
			let [row] = (result.rows ?? []) as Array<{ kudos: number }>;
			return Number(row?.kudos ?? 0);
		},

		/** Each chapter's kudos across a story of any length; a chapter with none is missing. */
		async inStory(storyId: string): Promise<Map<string, number>> {
			let result = await this.db.exec(sql`
				select "story_kudos"."chapter_id" as "chapter", sum("story_kudos"."amount") as "kudos"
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
