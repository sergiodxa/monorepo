/**
 * Answers what macOS sends the server: a menu, dock or menu bar command (copy, a new
 * window, locking the private note) and a changed setting. Each keeps the dock, menu bar and widget in line with the notes `store` holds.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { on, windows } from "@sdxc/desktop/native";

import type { NoteStore } from "~/app/models/notes";

import { copyNote, syncDesktop } from "~/app/services/desktop";
import { lock } from "~/app/services/vault";

/**
 * Starts listening and syncs once, so the dock and widget are right from launch.
 *
 * @returns A function that stops listening.
 */
export function listenToDesktop(store: NoteStore): () => void {
	let stops = [
		on("command", ({ command }) => void runCommand(store, command)),
		on("setting", async () => syncDesktop(await store.list())),
	];
	void store.list().then(syncDesktop);
	return () => {
		for (let stop of stops) stop();
	};
}

/** Runs a command the server handles: copy the latest note, open a window, or lock the vault. */
async function runCommand(store: NoteStore, command: string): Promise<void> {
	if (command === "new-window") {
		await windows.open("/");
	} else if (command === "lock-vault") {
		await lock();
	} else if (command === "copy-latest") {
		let [latest] = await store.list();
		if (latest !== undefined) await copyNote(latest.body);
	}
}
