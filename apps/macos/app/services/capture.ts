/**
 * Notes that arrive from outside the window: another app's selection through Services, a
 * Shortcut or Siri, a line typed in a notification's reply. Each holds the form's limit
 * and brings the dock, widget and Spotlight in line, as adding one on the page does.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";
import type { Result } from "@sdxc/result";

import { failure, isFailure, success } from "@sdxc/result";
import { countCharacters } from "@sdxc/ui/character-count";

import type { Note, NoteStore } from "~/app/models/notes";

import { syncDesktop } from "~/app/services/desktop";
import { NOTE_MAX_LENGTH } from "~/config/notes";

/** The refusal for a note over the limit, as Shortcuts or the Services menu shows it. */
function tooLong({ t }: I18n): Error {
	return new Error(t("capture.tooLong", { max: NOTE_MAX_LENGTH }));
}

/** `text` trimmed, or why it cannot be a note, in `intl`'s language. */
function noteText(text: string | null | undefined, intl: I18n): Result<string, Error> {
	let body = (text ?? "").trim();
	if (body === "") return failure(new Error(intl.t("capture.empty")));
	if (countCharacters(body) > NOTE_MAX_LENGTH) return failure(tooLong(intl));
	return success(body);
}

/**
 * Saves `text` as the newest note and answers it, or fails with the reason, in `intl`'s
 * language, when it is empty or over the limit, leaving the notes as they were.
 */
export async function captureNote(
	store: NoteStore,
	text: string | null | undefined,
	intl: I18n,
): Promise<Result<Note, Error>> {
	let body = noteText(text, intl);
	if (isFailure(body)) return body;
	await store.add(body.data);
	let notes = await store.list();
	await syncDesktop(notes, intl);
	let [saved] = notes;
	return saved === undefined ? failure(new Error(intl.t("capture.empty"))) : success(saved);
}

/**
 * Adds `line` to the end of note `id`, as a notification's Add a Line reply does, when the
 * longer note still fits the limit; otherwise the note stays as it was.
 */
export async function appendLine(
	store: NoteStore,
	id: number,
	line: string | undefined,
	intl: I18n,
): Promise<Result<void, Error>> {
	let text = noteText(line, intl);
	if (isFailure(text)) return text;
	let note = (await store.list()).find((entry) => entry.id === id);
	if (note === undefined) return failure(new Error(intl.t("capture.gone")));
	if (countCharacters(`${note.body}\n${text.data}`) > NOTE_MAX_LENGTH) {
		return failure(tooLong(intl));
	}
	await store.append(id, text.data);
	await syncDesktop(await store.list(), intl);
	return success(undefined);
}
