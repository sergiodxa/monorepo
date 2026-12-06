/**
 * The notes the window is holding, kept in the app's storage under one key so they
 * are there again after a quit. A stored value this version cannot read starts the
 * list over rather than failing every page.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { KeyValueStorage } from "@sdxc/desktop";

import { createMemoryStorage } from "@sdxc/desktop";
import { isSuccess, wrap } from "@sdxc/result";
import * as s from "remix/data-schema";

/** The storage key the list is written under. */
const NOTES_KEY = "notes";

/** The stored shape, checked on every read because the disk outlives any one build. */
const STORED_NOTES = s.array(s.object({ body: s.string() }));

/** One note, as the visitor wrote it. */
export interface Note {
	body: string;
}

/** The list the home page reads and the form appends to. */
export interface NoteStore {
	/** Notes newest first. */
	list(): Note[];
	/** Remembers `body` at the front of the list. */
	add(body: string): void;
	/** Forgets every note. */
	clear(): void;
}

/**
 * The list in `storage`. Two stores over one storage share their notes; omitting
 * it gives a list of its own that ends with the store.
 */
export function createNoteStore(storage: KeyValueStorage = createMemoryStorage()): NoteStore {
	return {
		list() {
			return read(storage);
		},
		add(body: string) {
			storage.setItem(NOTES_KEY, JSON.stringify([{ body }, ...read(storage)]));
		},
		clear() {
			storage.removeItem(NOTES_KEY);
		},
	};
}

/** The stored notes, or none when the value is missing or not a list of notes. */
function read(storage: KeyValueStorage): Note[] {
	let raw = storage.getItem(NOTES_KEY);
	if (raw === null) return [];
	let result = s.parseSafe(STORED_NOTES, parseJSON(raw));
	return result.success ? result.value : [];
}

/** `raw` as JSON, or `undefined` when it is not JSON, which the schema then refuses. */
function parseJSON(raw: string): unknown {
	let parsed = wrap((): unknown => JSON.parse(raw));
	return isSuccess(parsed) ? parsed.data : undefined;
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
