/**
 * Answers what macOS sends the server: a menu, dock or menu bar command and a changed
 * setting. Each keeps the dock, menu bar and widget in line with the notes `store` holds.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { on } from "@sdxc/desktop/native";

import type { NoteStore } from "~/app/models/notes";

import { copyNote, syncDesktop } from "~/app/services/desktop";

/**
 * Starts listening and syncs once, so the dock and widget are right from launch.
 *
 * @returns A function that stops listening.
 */
export function listenToDesktop(store: NoteStore): () => void {
	let stops = [
		on("command", async ({ command }) => {
			if (command !== "copy-latest") return;
			let [latest] = store.list();
			if (latest !== undefined) await copyNote(latest.body);
		}),
		on("setting", () => void syncDesktop(store.list())),
	];
	void syncDesktop(store.list());
	return () => {
		for (let stop of stops) stop();
	};
}
