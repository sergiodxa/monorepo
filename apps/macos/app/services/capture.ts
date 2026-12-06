/**
 * Notes that arrive from outside the window: another app's selection through Services, a
 * Shortcut or Siri, a line typed in a notification's reply. Each holds the form's limit
 * and brings the dock, widget and Spotlight in line, as adding one on the page does.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import { failure, isFailure, success } from "@sdxc/result";
import { countCharacters } from "@sdxc/ui/character-count";

import type { Note, NoteStore } from "~/app/models/notes";

import { syncDesktop } from "~/app/services/desktop";
import { NOTE_MAX_LENGTH } from "~/config/notes";

/** Why a captured text was refused, as Shortcuts or the Services menu shows it. */
export const CAPTURE_REFUSALS = {
	empty: "There was no text to save as a note.",
	tooLong: `A note holds up to ${NOTE_MAX_LENGTH} characters.`,
} as const;

/** `text` trimmed, or why it cannot be a note. */
function noteText(text: string | null | undefined): Result<string, Error> {
	let body = (text ?? "").trim();
	if (body === "") return failure(new Error(CAPTURE_REFUSALS.empty));
	if (countCharacters(body) > NOTE_MAX_LENGTH) return failure(new Error(CAPTURE_REFUSALS.tooLong));
	return success(body);
}

/**
 * Saves `text` as the newest note and answers it, or fails with the reason when it is
 * empty or over the limit, leaving the notes as they were.
 */
export async function captureNote(
	store: NoteStore,
	text: string | null | undefined,
): Promise<Result<Note, Error>> {
	let body = noteText(text);
	if (isFailure(body)) return body;
	await store.add(body.data);
	let notes = await store.list();
	await syncDesktop(notes);
	let [saved] = notes;
	return saved === undefined ? failure(new Error(CAPTURE_REFUSALS.empty)) : success(saved);
}

/**
 * Adds `line` to the end of note `id`, as a notification's Add a Line reply does, when the
 * longer note still fits the limit; otherwise the note stays as it was.
 */
export async function appendLine(
	store: NoteStore,
	id: number,
	line: string | undefined,
): Promise<Result<void, Error>> {
	let text = noteText(line);
	if (isFailure(text)) return text;
	let note = (await store.list()).find((entry) => entry.id === id);
	if (note === undefined) return failure(new Error("The note is gone."));
	if (countCharacters(`${note.body}\n${text.data}`) > NOTE_MAX_LENGTH) {
		return failure(new Error(CAPTURE_REFUSALS.tooLong));
	}
	await store.append(id, text.data);
	await syncDesktop(await store.list());
	return success(undefined);
}
