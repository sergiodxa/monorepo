/**
 * Answers what macOS sends the server: a command from a menu, a note's right-click menu,
 * the dock or the menu bar, an Open Recent choice and a changed setting. Each keeps the
 * dock, menu bar and widget in line with the notes `store` holds.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { on, shell, windows } from "@sdxc/desktop/native";

import type { NoteStore } from "~/app/models/notes";

import { copyNote, openNoteWindow, syncDesktop } from "~/app/services/desktop";
import { lock } from "~/app/services/vault";

/**
 * Starts listening and syncs once, so the dock and widget are right from launch.
 *
 * @returns A function that stops listening.
 */
export function listenToDesktop(store: NoteStore): () => void {
	let stops = [
		on("command", ({ command, context }) => void runCommand(store, command, context)),
		on("open-file", ({ path }) => void shell.showInFinder([path])),
		on("setting", async () => syncDesktop(await store.list())),
	];
	void store.list().then(syncDesktop);
	return () => {
		for (let stop of stops) stop();
	};
}

/** The note a right-click menu was opened on, from its `data-desktop-context` index. */
async function contextNote(store: NoteStore, context: string | undefined) {
	let index = Number(context);
	let note = Number.isInteger(index) ? (await store.list())[index] : undefined;
	return note === undefined ? undefined : { note, index };
}

/**
 * Runs a command the server handles: copy the latest or the right-clicked note, open a
 * window, or lock the vault. A right-click command names its note in `context`.
 */
async function runCommand(store: NoteStore, command: string, context?: string): Promise<void> {
	if (command === "copy-note" || command === "open-note-window") {
		let target = await contextNote(store, context);
		if (target === undefined) return;
		if (command === "copy-note") await copyNote(target.note.body);
		else await openNoteWindow(target.note, target.index);
	} else if (command === "new-window") {
		await windows.open("/");
	} else if (command === "lock-vault") {
		await lock();
	} else if (command === "copy-latest") {
		let [latest] = await store.list();
		if (latest !== undefined) await copyNote(latest.body);
	}
}
