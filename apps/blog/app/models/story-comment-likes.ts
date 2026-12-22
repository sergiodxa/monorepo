/**
 * Likes readers gave comments: one row per reader and comment, known only by a hash. Counts
 * always come from the rows themselves, so taking a like back removes it from them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createModel } from "@sdxc/data-model";
import { inList, sql } from "remix/data-table";

import type { CommentSubject } from "~/app/models/story-comments";

import { storyCommentLikes } from "~/database/schema";

/** A comment's likes as one reader sees them. */
export interface CommentLikes {
	count: number;
	/** Whether one of them is the reader's own. */
	liked: boolean;
}

export const StoryCommentLikes = createModel(storyCommentLikes, {
	methods: {
		/** Stores the reader's like in one statement; sent again, it changes nothing. */
		async give(row: {
			comment_id: string;
			voter_hash: string;
			ip_hash: string;
			created_at: string;
		}): Promise<void> {
			await this.db.exec(sql`
				insert into "story_comment_likes" ("comment_id", "voter_hash", "ip_hash", "created_at")
				values (${row.comment_id}, ${row.voter_hash}, ${row.ip_hash}, ${row.created_at})
				on conflict ("comment_id", "voter_hash") do nothing
			`);
		},

		/** Removes the comment's likes stored under any of the reader's hashes. */
		async takeBack(commentId: string, voterHashes: ReadonlyArray<string>): Promise<void> {
			if (voterHashes.length === 0) return;
			await this.query()
				.where({ comment_id: commentId })
				.where(inList("voter_hash", [...voterHashes]))
				.delete();
		},

		/** One comment's likes. */
		async onComment(commentId: string, voterHashes: ReadonlyArray<string>): Promise<CommentLikes> {
			let result = await this.db.exec(sql`
				select count(*) as "count",
					coalesce(max("voter_hash" in (select "value" from json_each(${JSON.stringify(voterHashes)}))), 0) as "liked"
				from "story_comment_likes" where "comment_id" = ${commentId}
			`);
			let [row] = (result.rows ?? []) as Array<{ count: number; liked: number }>;
			return { count: Number(row?.count ?? 0), liked: Number(row?.liked ?? 0) === 1 };
		},

		/**
		 * The likes of every comment on a story or a chapter, its paragraphs' included, in one read
		 * however long the thread is; a comment with none is missing.
		 */
		async onSubject(
			subject: CommentSubject,
			voterHashes: ReadonlyArray<string>,
		): Promise<Map<string, CommentLikes>> {
			let chapterId = subject.type === "chapter" ? subject.chapterId : null;
			let result = await this.db.exec(sql`
				select "likes"."comment_id" as "comment", count(*) as "count",
					max("likes"."voter_hash" in (select "value" from json_each(${JSON.stringify(voterHashes)}))) as "liked"
				from "story_comment_likes" as "likes"
				join "story_comments" as "comments" on "comments"."id" = "likes"."comment_id"
				where "comments"."story_id" = ${subject.storyId} and "comments"."chapter_id" is ${chapterId}
				group by "likes"."comment_id"
			`);
			let rows = (result.rows ?? []) as Array<{ comment: string; count: number; liked: number }>;
			return new Map(
				rows.map((row) => [
					row.comment,
					{ count: Number(row.count), liked: Number(row.liked) === 1 },
				]),
			);
		},
	},
});

export default StoryCommentLikes;
