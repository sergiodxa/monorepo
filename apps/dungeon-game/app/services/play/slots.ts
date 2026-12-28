/**
 * The places the browser has for games, one beside the other: reading, erasing and writing each one, and
 * which was played last. The first keeps the name it had when it was the only one, so its game goes on.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure, isSuccess, wrap } from "@sdxc/result";

import type { Save } from "~/app/services/game/save";
import type { Progress } from "~/app/services/game/types";

import { readSave } from "~/app/services/game/save";

import { isAlive } from "./graveyard";
import { isLater } from "./version";

/** The places, in the order the player sees them. */
export const SLOTS = [1, 2, 3] as const;

/** One of the places, by the number the player reads. */
export type Slot = (typeof SLOTS)[number];

/** Where the browser keeps the game of each place. */
const KEYS: Readonly<Record<Slot, string>> = {
	1: "dungeon-game:save",
	2: "dungeon-game:save-2",
	3: "dungeon-game:save-3",
};

/** Where the browser keeps the number of the place played last. */
const LAST_KEY = "dungeon-game:slot";

/** A game as a place holds it, or as the page has it while the browser keeps nothing. */
export interface KeptGame extends Pick<Save, "seed" | "look" | "trip"> {
	progress: Progress;
}

/**
 * What a place holds: a game, nothing, one from a later version of the game, or something nobody can read,
 * which stays until the player agrees to lose it. A game whose only life ended leaves its place free.
 */
export type Kept = KeptGame | "newer" | "broken" | null;

/** Whether a place has a game this page can open. */
export function isOpenable(kept: Kept): kept is KeptGame {
	return kept !== null && kept !== "newer" && kept !== "broken";
}

/** Whether a later version wrote a game. Opening it here would lose whatever this one does not know. */
function isFromLater(stored: string): boolean {
	let game = wrap(() => JSON.parse(stored) as { build?: unknown } | null);
	return isSuccess(game) && isLater(game.data?.build);
}

/** Reads what a place holds now. */
export async function readSlot(slot: Slot): Promise<Kept> {
	let kept = wrap(() => localStorage.getItem(KEYS[slot]));
	if (isFailure(kept) || kept.data === null) return null;
	if (isFromLater(kept.data)) return "newer";
	let saved = await readSave(kept.data);
	if (isFailure(saved)) return "broken";
	return isAlive(saved.data.progress.world) ? saved.data : null;
}

/** Writes a game in a place, answering whether the browser kept it. */
export function writeSlot(slot: Slot, game: string): boolean {
	return isSuccess(wrap(() => localStorage.setItem(KEYS[slot], game)));
}

/** Leaves a place free. */
export function eraseSlot(slot: Slot): void {
	wrap(() => localStorage.removeItem(KEYS[slot]));
}

/** The place as a number the page wrote, or null for anything else. */
export function slotOf(text: string | null | undefined): Slot | null {
	return SLOTS.find((slot) => String(slot) === text) ?? null;
}

/** The place played last on this browser, which is the first one until another is played. */
export function lastSlot(): Slot {
	let kept = wrap(() => localStorage.getItem(LAST_KEY));
	return slotOf(isSuccess(kept) ? kept.data : null) ?? SLOTS[0];
}

/** Remembers the place being played, which is the one the title continues. */
export function rememberSlot(slot: Slot): void {
	wrap(() => localStorage.setItem(LAST_KEY, String(slot)));
}

/**
 * What tells the game of a place from any other, or null for a free one. It stays the same however much
 * the game goes on, so a place that changed hands in another tab is noticed.
 */
export function nameOf(kept: Kept): string | null {
	if (!isOpenable(kept)) return kept;
	return `${kept.seed}:${kept.progress.world?.run ?? ""}`;
}
