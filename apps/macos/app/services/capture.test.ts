/**
 * Tests for notes that arrive from outside the window: the text is trimmed and held to the
 * form's limit, and a reply line is appended only while the note still fits.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure, isSuccess } from "@sdxc/result";
import { afterEach, describe, expect, test } from "vitest";

import { openDatabase } from "~/app/initializers/database";
import { translate } from "~/app/initializers/i18n";
import { createNoteStore } from "~/app/models/notes";
import { appendLine, captureNote } from "~/app/services/capture";
import { installNative, restoreNative } from "~/app/test/native";

/** The English translator the refusals are written in. */
const EN = translate("en").intl;

afterEach(() => restoreNative());

/** An empty store over a fresh database. */
async function store() {
	installNative();
	return createNoteStore(await openDatabase());
}

describe("captureNote", () => {
	test("saves the trimmed text as the newest note and answers it", async () => {
		let notes = await store();
		let saved = await captureNote(notes, "  From another app \n", EN);

		expect(isSuccess(saved) && saved.data.body).toBe("From another app");
		expect((await notes.list()).map((note) => note.body)).toEqual(["From another app"]);
	});

	test("refuses empty or overlong text and leaves the notes alone", async () => {
		let notes = await store();
		let empty = await captureNote(notes, "   ", EN);
		let long = await captureNote(notes, "x".repeat(281), EN);

		expect(isFailure(empty) && empty.error.message).toBe("There was no text to save as a note.");
		expect(isFailure(long) && long.error.message).toBe("A note holds up to 280 characters.");
		expect(await notes.list()).toEqual([]);
	});
});

describe("appendLine", () => {
	test("adds the line under the note it names", async () => {
		let notes = await store();
		await notes.add("Groceries");
		let [note] = await notes.list();
		let added = await appendLine(notes, note?.id ?? 0, " milk ", EN);

		expect(isSuccess(added)).toBe(true);
		expect((await notes.list())[0]?.body).toBe("Groceries\nmilk");
	});

	test("leaves a note that would grow past the limit, and a missing note", async () => {
		let notes = await store();
		await notes.add("x".repeat(278));
		let [note] = await notes.list();

		expect(isFailure(await appendLine(notes, note?.id ?? 0, "too long", EN))).toBe(true);
		expect(isFailure(await appendLine(notes, 999, "line", EN))).toBe(true);
		expect((await notes.list())[0]?.body).toBe("x".repeat(278));
	});
});
