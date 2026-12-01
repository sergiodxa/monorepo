/**
 * Data-table schema for the `posts` table. Defines the shared record for all
 * post-like content (articles, tutorials, likes, comments, glossary), enforcing
 * an author foreign key, an enumerated type, and validated audit timestamps.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { TableRow } from "remix/data-table";

import { column as c, table } from "remix/data-table";

import type { InsertRow } from "./types/insert-row";

import { validateTimestamps } from "./validations/timestamps";

/**
 * Canonical post record shared by public content and internal post-like entities.
 * Enforces author integrity, constrains valid post kinds, and accepts nullable
 * `published_at` so repositories can model immediate publish vs scheduled preview.
 */
export const posts = table({
	name: "posts",
	timestamps: {
		createdAt: "created_at",
		updatedAt: "updated_at",
	},
	columns: {
		id: c.text().primaryKey(),
		created_at: c.text(),
		updated_at: c.text(),
		author_id: c.text().references("users", "id", "fk_posts_author_id").onDelete("cascade"),
		type: c.enum([
			"like",
			"tutorial",
			"article",
			"comment",
			"glossary",
			"release",
			"note",
			"til",
			"chapter",
		]),
		published_at: c.text().nullable(),
		/** Set when the post is deleted; its URL then answers 410 instead of 404. */
		deleted_at: c.text().nullable(),
		/** When the post last sent its Webmentions; `null` when it never has. */
		mentions_sent_at: c.text().nullable(),
		/** When followers were first sent the post's `Create`; `null` while they never were. */
		federated_at: c.text().nullable(),
	},
	validate({ value }) {
		return validateTimestamps(value, [
			{ name: "created_at", nullable: false },
			{ name: "updated_at", nullable: false },
			{ name: "published_at", nullable: true },
			{ name: "deleted_at", nullable: true },
			{ name: "mentions_sent_at", nullable: true },
			{ name: "federated_at", nullable: true },
		]);
	},
});

/**
 * Persisted post shape returned by repository reads.
 */
export type SelectPost = TableRow<typeof posts>;

/**
 * Insert payload contract for creating post records.
 */
export type InsertPost = InsertRow<typeof posts>;
