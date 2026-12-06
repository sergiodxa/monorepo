/**
 * Answers what macOS sends the server: commands, opened and dropped files, a continued
 * activity, notification actions, the Services entry, the Shortcut and a changed setting.
 * Each keeps the dock, menu bar, widget and Spotlight in line with the notes `store` holds.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { DesktopEvents } from "@sdxc/desktop/native";

import { app, intents, on, services, shell, windows } from "@sdxc/desktop/native";
import { isFailure } from "@sdxc/result";

import type { Note, NoteStore } from "~/app/models/notes";

import { appendLine, captureNote } from "~/app/services/capture";
import {
	copyNote,
	NOTE_ACTIONS,
	noteTitle,
	openNoteWindow,
	remindLater,
	syncDesktop,
} from "~/app/services/desktop";
import { readAloud, remindTomorrow } from "~/app/services/note-actions";
import { importFiles, isImportable } from "~/app/services/transfer";
import { lock } from "~/app/services/vault";
import { NOTES_DROP } from "~/config/notes";

/**
 * Starts listening and syncs once, so the dock and widget are right from launch.
 *
 * @returns A function that stops listening.
 */
export function listenToDesktop(store: NoteStore): () => void {
	let stops = [
		on("command", ({ command, context }) => void runCommand(store, command, context)),
		on("open-file", ({ path }) => void openFile(store, path)),
		on("drop", ({ paths, target }) => {
			if (target === NOTES_DROP) void importFiles(store, paths);
		}),
		on("continue", ({ path }) => void continueActivity(path)),
		on("notification", (event) => void answerNotification(store, event)),
		on("setting", async () => syncDesktop(await store.list())),
		services.handle("save-as-note", async ({ text }) => {
			await captureNote(store, text);
		}),
		intents.handle("add-note", async ({ text }) => {
			let saved = await captureNote(store, typeof text === "string" ? text : null);
			return isFailure(saved) ? saved.error.message : `Added “${noteTitle(saved.data.body)}”.`;
		}),
	];
	void store.list().then(syncDesktop);
	return () => {
		for (let stop of stops) stop();
	};
}

/**
 * Imports a Markdown or text file opened from Finder or dropped on the Dock icon, and
 * shows any other file, such as a PDF from Open Recent, in Finder.
 */
async function openFile(store: NoteStore, path: string): Promise<void> {
	if (isImportable(path)) await importFiles(store, [path]);
	else await shell.showInFinder([path]);
}

/**
 * Brings the app forward for a note continued from Handoff or Spotlight; the window
 * already opened its page. An activity with no path opens the notes in a new window.
 */
async function continueActivity(path: string | null): Promise<void> {
	if (path === null) await windows.open("/");
	await app.focus();
}

/** Runs the saved-note notification's Remind Me or Add a Line; a plain click needs nothing. */
async function answerNotification(
	store: NoteStore,
	{ action, data, reply }: DesktopEvents["notification"],
): Promise<void> {
	if (action === NOTE_ACTIONS.snooze.id) await remindLater(data);
	else if (action === NOTE_ACTIONS.addLine.id) await appendLine(store, Number(data.note), reply);
}

/** The note a right-click menu was opened on, from its `data-desktop-context` index. */
async function contextNote(store: NoteStore, context: string | undefined) {
	let index = Number(context);
	let note = Number.isInteger(index) ? (await store.list())[index] : undefined;
	return note === undefined ? undefined : { note, index };
}

/** What each right-click command does to the note it was opened on, at `index` in the list. */
const NOTE_COMMANDS: Record<string, (note: Note, index: number) => Promise<unknown>> = {
	"copy-note": (note) => copyNote(note.body),
	"open-note-window": (note, index) => openNoteWindow(note, index),
	"open-note-tab": (note, index) => openNoteWindow(note, index, { tab: true }),
	"remind-note": (note) => remindTomorrow(note),
	"read-note": (note) => readAloud(note.body),
};

/**
 * Runs a command the server handles: one of {@link NOTE_COMMANDS} on the right-clicked note,
 * named in `context`, copy the latest note, open a window, or lock the vault.
 */
async function runCommand(store: NoteStore, command: string, context?: string): Promise<void> {
	let onNote = Object.hasOwn(NOTE_COMMANDS, command) ? NOTE_COMMANDS[command] : undefined;
	if (onNote !== undefined) {
		let target = await contextNote(store, context);
		if (target !== undefined) await onNote(target.note, target.index);
	} else if (command === "new-window") {
		await windows.open("/");
	} else if (command === "lock-vault") {
		await lock();
	} else if (command === "copy-latest") {
		let [latest] = await store.list();
		if (latest !== undefined) await copyNote(latest.body);
	}
}
