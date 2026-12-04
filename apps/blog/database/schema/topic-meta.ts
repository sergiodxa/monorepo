/**
 * Data-table schema for the `topic_meta` table: open-ended attributes of a specialized topic,
 * one row per key, removed with their topic. A notebook's color or a story's synopsis lives
 * here, so a new kind of collection needs no new column.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { TableRow } from "remix/data-table";

import { column as c, table } from "remix/data-table";

import { validateTimestamps } from "./validations/timestamps";

/** Key-value attributes of a topic; rows go when their topic is deleted. */
export const topicMeta = table({
	name: "topic_meta",
	timestamps: {
		createdAt: "created_at",
		updatedAt: "updated_at",
	},
	columns: {
		id: c.text().primaryKey(),
		created_at: c.text(),
		updated_at: c.text(),
		topic_id: c.text().references("topics", "id", "fk_topic_meta_topic_id").onDelete("cascade"),
		key: c.text(),
		value: c.text(),
	},
	validate({ value }) {
		return validateTimestamps(value, [
			{ name: "created_at", nullable: false },
			{ name: "updated_at", nullable: false },
		]);
	},
});

/** Persisted topic attribute row. */
export type SelectTopicMeta = TableRow<typeof topicMeta>;
