/**
 * The notes the window is holding, in the `notes` table of the app's SQLite database,
 * read and written through `remix/data-table`, newest first. They stay on disk across
 * quits and rebuilds.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Database } from "remix/data-table";

import { column as c, table } from "remix/data-table";

/** The table the notes live in, as the first migration creates it. */
export const NOTES_TABLE = table({
	name: "notes",
	columns: { id: c.integer().primaryKey(), body: c.text() },
});

/** One note, as the visitor wrote it. */
export interface Note {
	body: string;
}

/** The list the home page reads and the form appends to. */
export interface NoteStore {
	/** Notes newest first. */
	list(): Promise<Note[]>;
	/** Remembers `body` at the front of the list. */
	add(body: string): Promise<void>;
	/** Forgets every note. */
	clear(): Promise<void>;
}

/** The notes in `db`, which must have the `notes` table the migrations create. */
export function createNoteStore(db: Database): NoteStore {
	return {
		async list() {
			let rows = await db.findMany(NOTES_TABLE, { orderBy: ["id", "desc"] });
			return rows.map((row) => ({ body: row.body }));
		},
		async add(body: string) {
			await db.exec("insert into notes (body) values (?)", [body]);
		},
		async clear() {
			await db.exec("delete from notes");
		},
	};
}

/** `notes` as a Markdown list, one note per item, in the order given. */
export function notesToMarkdown(notes: Note[]): string {
	return `# Notes\n\n${notes.map((note) => `- ${note.body.replaceAll("\n", " ")}`).join("\n")}\n`;
}

/**
 * The notes in a text file: one per non-empty line, with a Markdown list marker or a
 * heading dropped, and lines over `maxLength` characters left out.
 */
export function notesFromText(text: string, maxLength: number): Note[] {
	return text
		.split("\n")
		.filter((line) => !line.startsWith("#"))
		.map((line) => line.replace(/^\s*[-*]\s+/, "").trim())
		.filter((body) => body !== "" && body.length <= maxLength)
		.map((body) => ({ body }));
}
