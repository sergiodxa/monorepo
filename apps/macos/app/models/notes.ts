/**
 * The notes the window is holding, in the `notes` table of the app's SQLite database,
 * newest first. They stay on disk across quits and rebuilds, and every store over one
 * database hears the others' changes.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Database } from "remix/data-table";

import { createModel } from "@sdxc/data-model";
import { unwrap } from "@sdxc/result";
import { sql } from "remix/data-table";

import { notes } from "~/database/schema";

/** The stored notes. SQLite numbers a new one, so `create` takes its text alone. */
export const Notes = createModel(notes, {
	optional: ["id"],
	scopes: {
		newestFirst: (query) => query.orderBy("id", "desc"),
	},
	methods: {
		/** Adds `line` to a note in one statement, so two lines sent at once are both kept. */
		async append(id: number, line: string): Promise<void> {
			await this.db.exec(
				sql`update "notes" set "body" = "body" || char(10) || ${line} where "id" = ${id}`,
			);
		},
	},
});

/** A note's text, as the visitor wrote it or a file, a service or a shortcut sent it. */
export interface NoteDraft {
	body: string;
}

/** One stored note; `id` stays the same while the note's place in the list moves. */
export interface Note extends NoteDraft {
	id: number;
}

/** Hears that the notes changed, with the revision the change made. */
export interface NoteListener {
	(revision: number): void;
}

/** The list the home page reads and the form appends to. */
export interface NoteStore {
	/** Notes newest first. */
	list(): Promise<Note[]>;
	/** Remembers `body` at the front of the list. */
	add(body: string): Promise<void>;
	/** Adds `line` on a new line at the end of note `id`; a missing note is left alone. */
	append(id: number, line: string): Promise<void>;
	/** Forgets every note. */
	clear(): Promise<void>;
	/** Counts the changes made since launch, so a page can tell its list went stale. */
	revision(): number;
	/** Calls `listener` after each change to the notes; returns a function that stops it. */
	subscribe(listener: NoteListener): () => void;
}

/** The change listeners and revision of one database, shared by every store over it. */
interface NoteChanges {
	revision: number;
	listeners: Set<NoteListener>;
}

/** Changes by database, so the router's store and the desktop listeners' store hear each other. */
const CHANGES = new WeakMap<Database, NoteChanges>();

/** The changes record of `db`, made on first use. */
function changesOf(db: Database): NoteChanges {
	let changes = CHANGES.get(db) ?? { revision: 0, listeners: new Set() };
	CHANGES.set(db, changes);
	return changes;
}

/** Counts a change to `db` and tells every listener; one that throws leaves the others called. */
function changed(db: Database): void {
	let changes = changesOf(db);
	changes.revision += 1;
	for (let listener of changes.listeners) queueMicrotask(() => listener(changes.revision));
}

/** The notes in `db`, which must have the `notes` table the migrations create. */
export function createNoteStore(db: Database): NoteStore {
	let model = Notes.bind({ db });

	return {
		async list() {
			return await model.newestFirst().all();
		},
		async add(body: string) {
			unwrap(await model.create({ body }));
			changed(db);
		},
		async append(id: number, line: string) {
			await model.append(id, line);
			changed(db);
		},
		async clear() {
			await model.query().delete();
			changed(db);
		},
		revision() {
			return changesOf(db).revision;
		},
		subscribe(listener) {
			let { listeners } = changesOf(db);
			listeners.add(listener);
			return () => listeners.delete(listener);
		},
	};
}

/** `notes` as a Markdown list, one note per item, in the order given. */
export function notesToMarkdown(notes: NoteDraft[]): string {
	return `# Notes\n\n${notes.map((note) => `- ${note.body.replaceAll("\n", " ")}`).join("\n")}\n`;
}

/**
 * The notes in a text file: one per non-empty line, with a Markdown list marker or a
 * heading dropped, and lines over `maxLength` characters left out.
 */
export function notesFromText(text: string, maxLength: number): NoteDraft[] {
	return text
		.split("\n")
		.filter((line) => !line.startsWith("#"))
		.map((line) => line.replace(/^\s*[-*]\s+/, "").trim())
		.filter((body) => body !== "" && body.length <= maxLength)
		.map((body) => ({ body }));
}
