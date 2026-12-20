/**
 * Renders an import's rows as a SQL file of `INSERT` statements, one row per statement, so
 * `wrangler d1 execute --file` can load a whole manuscript into production in one upload, far
 * past the query limit a single Worker invocation has.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { ImportRows } from "~/app/services/stories/import";

/** A value a stored column holds. */
export type SqlValue = string | number | null;

/** The columns of a new story; every other column takes its default. */
export interface NewStoryRow {
	id: string;
	slug: string;
	title: string;
	created_at: string;
	updated_at: string;
}

/**
 * `value` as a SQLite literal: `NULL`, a bare number, or a string quoted with every `'`
 * doubled. Newlines stay as they are, since a quoted SQLite string spans lines.
 */
export function sqlLiteral(value: SqlValue): string {
	if (value === null) return "NULL";
	if (typeof value === "number") return Number.isFinite(value) ? String(value) : "NULL";
	return `'${value.replaceAll("'", "''")}'`;
}

/** One `INSERT` of `row` into `table`, its columns in the row's key order. */
export function insertStatement(table: string, row: object): string {
	let entries = Object.entries(row) as Array<[string, SqlValue]>;
	let columns = entries.map(([column]) => `"${column}"`).join(", ");
	let values = entries.map(([, value]) => sqlLiteral(value)).join(", ");
	return `INSERT INTO "${table}" (${columns}) VALUES (${values});`;
}

/**
 * The SQL that writes `rows`, preceded by the story's own row when `story` is given; each
 * statement inserts rows whose references point only at rows inserted before it.
 *
 * @param rows The rows an import writes.
 * @param story The story to create first, when it does not exist yet.
 */
export function importSql(rows: ImportRows, story: NewStoryRow | null): string {
	let statements = [
		...(story === null ? [] : [insertStatement("stories", story)]),
		...rows.parts.map((row) => insertStatement("story_parts", row)),
		...rows.voices.map((row) => insertStatement("story_characters", row)),
		...rows.chapters.map((row) => insertStatement("story_chapters", row)),
		...rows.blocks.map((row) => insertStatement("story_blocks", row)),
	];
	return `${statements.join("\n")}\n`;
}
