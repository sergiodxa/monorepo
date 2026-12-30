/**
 * A game as a file the player keeps wherever they want, and back from one into a place of the browser. A
 * file may have been edited by hand or be about something else, so nothing of it is used until it is read.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure, isSuccess, wrap } from "@sdxc/result";

import { Game } from "~/app/services/game/engine";
import { readSave, SAVE_VERSION } from "~/app/services/game/save";

import type { KeptGame } from "./slots";

import { isAlive } from "./graveyard";
import { isLater, runningBuild } from "./version";

/** The largest file worth reading, in bytes: many times a game played for hundreds of days. */
const LARGEST = 10_000_000;

/** The kind of file it is. */
const KIND = "application/json";

/** Why a file cannot be taken: nobody can read it, a later version wrote it, or its only life ended here. */
export type Unusable = "broken" | "newer" | "ended";

/** A game out of a file, ready to be written in a place. */
export interface FiledGame {
	game: KeptGame;
	/** What the place will hold, with only what the game understands of the file. */
	stored: string;
}

/** A game as a file, with its lines apart so a person can read it. */
export function toFile({ look, progress, seed, trip }: KeptGame): File {
	let build = runningBuild() ?? undefined;
	let save = { version: SAVE_VERSION, build, seed, look, progress, trip };
	let name = `dungeon-game-${progress.god ?? "new"}-day-${progress.day}.json`;
	return new File([JSON.stringify(save, null, "\t")], name, { type: KIND });
}

/**
 * Reads the game of a file, or says why it cannot be taken. One that reads well but cannot be opened, as
 * a number changed by hand can leave it, counts as broken.
 */
export async function fromFile(file: Blob): Promise<FiledGame | Unusable> {
	if (file.size > LARGEST) return "broken";
	let text = await wrap(() => file.text());
	if (isFailure(text)) return "broken";
	let parsed = wrap(() => JSON.parse(text.data) as { build?: unknown } | null);
	if (isFailure(parsed)) return "broken";
	let build = parsed.data?.build;
	if (isLater(build)) return "newer";
	let read = await readSave(text.data);
	if (isFailure(read)) return "broken";
	let { look, progress, seed, trip } = read.data;
	if (!isAlive(progress.world)) return "ended";
	let copy = structuredClone({ progress, trip });
	if (isFailure(wrap(() => new Game(seed, copy.progress, { trip: copy.trip })))) return "broken";
	let stored = JSON.stringify({ version: SAVE_VERSION, build, seed, look, progress, trip });
	return { game: { look, progress, seed, trip }, stored };
}

/** Whether a file leaves through the menu a phone shares things with, which is where it asks for a folder. */
function isShared(file: File, isTouch: boolean): boolean {
	return isTouch && navigator.canShare?.({ files: [file] }) === true;
}

/**
 * Hands a file to the player, answering whether it left: a phone asks where it goes and may be told
 * nowhere, and a computer leaves it with the downloads.
 */
export async function handOver(file: File, isTouch: boolean): Promise<boolean> {
	if (isShared(file, isTouch)) {
		let shared = await wrap(() => navigator.share({ files: [file] }));
		if (isSuccess(shared)) return true;
		if (shared.error.name === "AbortError") return false;
	}
	let link = document.createElement("a");
	link.href = URL.createObjectURL(file);
	link.download = file.name;
	link.click();
	setTimeout(() => URL.revokeObjectURL(link.href), 60_000);
	return true;
}
