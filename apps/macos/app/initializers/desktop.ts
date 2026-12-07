/**
 * Answers what macOS sends the server: commands, opened and dropped files, a continued
 * activity, notification actions, the Services entry, the Shortcut, the Quick Note hotkey and
 * a changed setting.
 * Each keeps the dock, menu bar, widget and Spotlight in line with the notes `store` holds.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";

import { on } from "@sdxc/desktop/macos";
import * as app from "@sdxc/desktop/macos/app";
import * as hotkeys from "@sdxc/desktop/macos/hotkeys";
import * as intents from "@sdxc/desktop/macos/intents";
import * as notifications from "@sdxc/desktop/macos/notifications";
import * as services from "@sdxc/desktop/macos/services";
import * as shell from "@sdxc/desktop/macos/shell";
import * as windows from "@sdxc/desktop/macos/windows";
import { isFailure, isSuccess } from "@sdxc/result";

import type { Note, NoteStore } from "~/app/models/notes";

import { appendLine, captureNote } from "~/app/services/capture";
import {
	copyNote,
	noteTitle,
	openNoteWindow,
	relabelCommands,
	remindLater,
	syncDesktop,
} from "~/app/services/desktop";
import { readAloud, remindTomorrow } from "~/app/services/note-actions";
import { importFiles, isImportable } from "~/app/services/transfer";
import { lock } from "~/app/services/vault";
import hotkeyset from "~/config/hotkeys";
import intentset from "~/config/intents";
import { NOTES_DROP } from "~/config/notes";
import { notificationKinds } from "~/config/notifications";
import serviceset from "~/config/services";

/**
 * Starts listening, relabels the menu commands and syncs once, so the menus, dock and widget
 * are right from launch. Everything it shows macOS is in `intl`'s language, the Mac's own.
 *
 * @returns A function that stops listening.
 */
export function listenToDesktop(store: NoteStore, intl: I18n): () => void {
	let stops = [
		on("command", ({ command, context }) => void runCommand(store, intl, command, context)),
		on("open-file", ({ path }) => void openFile(store, path, intl)),
		on("drop", ({ paths, target }) => {
			if (target === NOTES_DROP) void importFiles(store, paths, intl);
		}),
		on("continue", ({ path }) => void continueActivity(path)),
		on("setting", async () => syncDesktop(await store.list(), intl)),
	];
	let automation = new AbortController();
	stops.push(() => automation.abort());
	answerAutomation(store, intl, automation.signal);
	void relabelCommands(intl);
	void store.list().then((notes) => syncDesktop(notes, intl));
	return () => {
		for (let stop of stops) stop();
	};
}

/**
 * Answers the Services entry, the Add Note shortcut, the saved-note notification's buttons and
 * the Quick Note hotkey until `signal` aborts; the first two save the text they receive as the
 * newest note, and the shortcut tells Shortcuts which note it added.
 */
function answerAutomation(store: NoteStore, intl: I18n, signal: AbortSignal): void {
	let saveAsNote = serviceset["save-as-note"];
	services
		.createServices(serviceset)
		.map(
			saveAsNote,
			services.createService(saveAsNote, async ({ selection }) => {
				await captureNote(store, selection.text ?? null, intl);
			}),
		)
		.listen({ signal });
	let addNote = intentset["add-note"];
	intents
		.createIntents(intentset)
		.map(
			addNote,
			intents.createIntent(addNote, async ({ params }) => {
				let saved = await captureNote(store, params.text, intl);
				if (isFailure(saved)) return saved;
				return intl.t("capture.added", { title: noteTitle(saved.data.body) });
			}),
		)
		.listen({ signal });
	let kinds = notificationKinds(intl);
	void notifications
		.createNotifications(kinds)
		.map(
			kinds.saved,
			notifications.createNotification(kinds.saved, async ({ action, data, reply }) => {
				let note = { id: data.note, body: data.body };
				if (action === "snooze") return remindLater(note, intl);
				if (action === "addLine") return appendLine(store, note.id, reply ?? undefined, intl);
			}),
		)
		.listen({ signal });
	void hotkeys
		.createHotkeys(hotkeyset)
		.map(hotkeyset.quickNote, hotkeys.createHotkey(hotkeyset.quickNote, showNotes))
		.listen({ signal });
}

/** Shows the notes list in the first open window, or a new one, and brings the app forward. */
async function showNotes(): Promise<void> {
	let open = await windows.list();
	let first = isSuccess(open) ? open.data[0] : undefined;
	if (first === undefined) await windows.open("/");
	else await first.navigate("/");
	await app.focus();
}

/**
 * Imports a Markdown or text file opened from Finder or dropped on the Dock icon, and
 * shows any other file, such as a PDF from Open Recent, in Finder.
 */
async function openFile(store: NoteStore, path: string, intl: I18n): Promise<void> {
	if (isImportable(path)) await importFiles(store, [path], intl);
	else await shell.showInFinder(path);
}

/**
 * Brings the app forward for a note continued from Handoff or Spotlight; the window
 * already opened its page. An activity with no path opens the notes in a new window.
 */
async function continueActivity(path: string | null): Promise<void> {
	if (path === null) await windows.open("/");
	await app.focus();
}

/** The note a right-click menu was opened on, from its `data-mac-context` index. */
async function contextNote(store: NoteStore, context: string | undefined) {
	let index = Number(context);
	let note = Number.isInteger(index) ? (await store.list())[index] : undefined;
	return note === undefined ? undefined : { note, index };
}

/** What each right-click command does to the note it was opened on, at `index` in the list. */
const NOTE_COMMANDS: Record<string, (note: Note, index: number, intl: I18n) => Promise<unknown>> = {
	"copy-note": (note) => copyNote(note.body),
	"open-note-window": (note, index) => openNoteWindow(note, index),
	"open-note-tab": (note, index) => openNoteWindow(note, index, { tab: true }),
	"remind-note": (note, _index, intl) => remindTomorrow(note, intl),
	"read-note": (note) => readAloud(note.body),
};

/**
 * Runs a command the server handles: one of {@link NOTE_COMMANDS} on the right-clicked note,
 * named in `context`, copy the latest note, open a window, or lock the vault.
 */
async function runCommand(
	store: NoteStore,
	intl: I18n,
	command: string,
	context?: string,
): Promise<void> {
	let onNote = Object.hasOwn(NOTE_COMMANDS, command) ? NOTE_COMMANDS[command] : undefined;
	if (onNote !== undefined) {
		let target = await contextNote(store, context);
		if (target !== undefined) await onNote(target.note, target.index, intl);
	} else if (command === "new-window") {
		await windows.open("/");
	} else if (command === "lock-vault") {
		await lock();
	} else if (command === "copy-latest") {
		let [latest] = await store.list();
		if (latest !== undefined) await copyNote(latest.body);
	}
}
