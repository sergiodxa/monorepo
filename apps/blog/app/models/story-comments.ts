/**
 * Readers' comments on stories and chapters: the reads every thread, paragraph count and
 * moderation check needs. Who may see a comment is the comments service's rule; these reads
 * answer rows by subject and status.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { ModelRow } from "@sdxc/data-model";

import { createModel } from "@sdxc/data-model";
import { generateUUID } from "@sdxc/uuid/v7";
import { gte, inList, isNull, notNull } from "remix/data-table";

import type { SelectStoryComment } from "~/database/schema";

import { storyComments } from "~/database/schema";

/** Where a comment is in moderation. */
export type CommentStatus = SelectStoryComment["status"];

/** What a thread hangs from: a story, a chapter, or one paragraph of a chapter. */
export type CommentSubject =
	| { type: "story"; storyId: string }
	| { type: "chapter"; storyId: string; chapterId: string; blockId: string | null };

/** The statuses a thread can show to someone: published ones, held ones to their author, gaps. */
const THREAD_STATUSES: Array<CommentStatus> = ["published", "pending", "deleted"];

export const StoryComments = createModel(storyComments, {
	generateId: generateUUID,
	optional: [
		"is_author",
		"quote",
		"review_reason",
		"spam_score",
		"spam_signals",
		"edited_at",
		"reply_emailed_at",
	],

	methods: {
		/**
		 * Every comment a thread may show, replies included, oldest first. A chapter thread with no
		 * paragraph holds the comments left on the chapter itself and those whose paragraph is gone.
		 */
		inThread(subject: CommentSubject) {
			let query = this.query()
				.where({ story_id: subject.storyId, subject_type: subject.type })
				.where(inList("status", THREAD_STATUSES));
			if (subject.type === "chapter") {
				query = query.where({ chapter_id: subject.chapterId });
				query =
					subject.blockId === null
						? query.where(isNull("block_id"))
						: query.where({ block_id: subject.blockId });
			}
			return query.orderBy("created_at", "asc").all();
		},

		/** Published comments per paragraph of a chapter, replies included. */
		async publishedPerBlock(chapterId: string): Promise<Map<string, number>> {
			let rows = await this.query()
				.where({ chapter_id: chapterId, status: "published" })
				.where(notNull("block_id"))
				.select("block_id")
				.all();
			let counts = new Map<string, number>();
			for (let row of rows) {
				if (row.block_id === null) continue;
				counts.set(row.block_id, (counts.get(row.block_id) ?? 0) + 1);
			}
			return counts;
		},

		/** How many comments the site received since `since`, held and refused ones aside. */
		receivedSince(since: string) {
			return this.query().where(gte("created_at", since)).count();
		},

		/** Whether the same text was posted anywhere on the site since `since`. */
		postedSince(bodyHash: string, since: string) {
			return this.query().where({ body_hash: bodyHash }).where(gte("created_at", since)).exists();
		},

		/** Whether a comment has replies, which keeps it in place as `[deleted]` once deleted. */
		hasReplies(id: string) {
			return this.query().where({ parent_id: id }).exists();
		},

		/** One moderation queue, newest first. */
		withStatus(status: CommentStatus) {
			return this.query().where({ status }).orderBy("created_at", "desc").all();
		},
	},
});

/** A comment, as reads return it. */
export type StoryComment = ModelRow<typeof StoryComments>;

export default StoryComments;
