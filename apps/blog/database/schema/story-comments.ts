/**
 * Data-table schema for reader comments on stories and chapters, and the standing of each person
 * who comments. A paragraph comment keeps a copy of the text it was left on, so an edit or a
 * removed paragraph never changes the context a comment was written in.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { TableRow } from "remix/data-table";

import { column as c, table } from "remix/data-table";

import { validateTimestamps } from "./validations/timestamps";

/** Where a comment is in moderation; only `published` reaches every reader. */
export const COMMENT_STATUSES = ["pending", "published", "hidden", "spam", "deleted"] as const;

/**
 * How far a commenter is trusted: a `new` one's comments wait for review until three are
 * approved, a `trusted` one's clean comments publish at once.
 */
export const COMMENTER_TRUST = ["new", "trusted"] as const;

/** One person's standing as a commenter, created with their first comment. */
export const storyCommenters = table({
	name: "story_commenters",
	primaryKey: "user_id",
	timestamps: { createdAt: "created_at", updatedAt: "updated_at" },
	columns: {
		user_id: c.text().primaryKey(),
		trust: c.enum(COMMENTER_TRUST),
		/** Comments approved since the commenter was last marked as a spammer. */
		approved_count: c.integer(),
		/** Whether an email tells them of each reply, which its stop link turns off. */
		reply_emails: c.boolean(),
		created_at: c.text(),
		updated_at: c.text(),
	},
	validate({ value }) {
		return validateTimestamps(value, [
			{ name: "created_at", nullable: false },
			{ name: "updated_at", nullable: false },
		]);
	},
});

/**
 * A comment on a story (`chapter_id` null) or a chapter, optionally on one of its paragraphs
 * (`block_id`), or a reply to a top-level comment (`parent_id`). `user_id` turns null when the
 * account is forgotten, and the comment then reads as deleted.
 */
export const storyComments = table({
	name: "story_comments",
	timestamps: { createdAt: "created_at", updatedAt: "updated_at" },
	columns: {
		id: c.text().primaryKey(),
		subject_type: c.enum(["story", "chapter"]),
		story_id: c.text(),
		chapter_id: c.text().nullable(),
		block_id: c.text().nullable(),
		parent_id: c.text().nullable(),
		user_id: c.text().nullable(),
		/** Whether an admin wrote it, which shows the "Author" badge. */
		is_author: c.boolean(),
		/** Plain text, where `||words||` hides a spoiler until the reader reveals it. */
		body: c.text(),
		/** SHA-256 of the normalized body, which finds the same text posted twice. */
		body_hash: c.text(),
		/** The paragraph's text when the comment was written, kept after the paragraph changes. */
		quote: c.text().nullable(),
		status: c.enum(COMMENT_STATUSES),
		/** Why moderation held or refused it, such as `contact` or `new-commenter`. */
		review_reason: c.text().nullable(),
		spam_score: c.decimal(8, 2),
		/** JSON array of the spam filter's signals. */
		spam_signals: c.text(),
		/** HMAC of the client's network under this month's key; the raw address is never kept. */
		ip_hash: c.text().nullable(),
		edited_at: c.text().nullable(),
		/** When whoever this reply answers was emailed about it, which happens once. */
		reply_emailed_at: c.text().nullable(),
		created_at: c.text(),
		updated_at: c.text(),
	},
	validate({ value }) {
		return validateTimestamps(value, [
			{ name: "created_at", nullable: false },
			{ name: "updated_at", nullable: false },
			{ name: "edited_at", nullable: true },
			{ name: "reply_emailed_at", nullable: true },
		]);
	},
});

/** One reader's like of a comment; the hashes are keyed, so neither names a reader or address. */
export const storyCommentLikes = table({
	name: "story_comment_likes",
	primaryKey: ["comment_id", "voter_hash"],
	columns: {
		comment_id: c.text(),
		voter_hash: c.text(),
		ip_hash: c.text(),
		created_at: c.text(),
	},
});

/** A stored comment. */
export type SelectStoryComment = TableRow<typeof storyComments>;
/** A commenter's stored standing. */
export type SelectStoryCommenter = TableRow<typeof storyCommenters>;
