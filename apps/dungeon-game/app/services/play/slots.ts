/**
 * The places the browser has for games, as many as fit in it: finding which are taken, reading, erasing and
 * writing each one, and which was played last. The first keeps the name it had when it was the only one.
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

/** One of the places, by the number the player reads, from 1 on. */
export type Slot = number;

/** The first place, whose name has no number. */
const FIRST: Slot = 1;

/** The name of the first place, which the others go on from: `dungeon-game:save-2`, `dungeon-game:save-3`. */
const KEY = "dungeon-game:save";

/** What the name of every place looks like, with the number of each one after the first. */
const NUMBERED = /^dungeon-game:save-([1-9]\d*)$/;

/** Where the browser tries whether another game fits, which is never one. */
const TRIAL_KEY = "dungeon-game:room";

/**
 * The room a game may end up taking, in characters: about what one weighs with every floor walked, every page of
 * the bestiary and the largest home full, in the middle of a trip. A new one weighs 4,000.
 */
const GROWN = 200_000;

/** Where the browser keeps the number of the place played last. */
const LAST_KEY = "dungeon-game:slot";

/** The name of a place in the browser. */
function keyOf(slot: Slot): string {
	return slot === FIRST ? KEY : `${KEY}-${slot}`;
}

/** The number of the place with a name, or null for the name of anything else. */
function slotNamed(key: string | null): Slot | null {
	if (key === KEY) return FIRST;
	let slot = Number(NUMBERED.exec(key ?? "")?.[1] ?? FIRST);
	return slot === FIRST ? null : slot;
}

/** The places with something written in them, in order. Nothing is read from them. */
export function takenSlots(): Slot[] {
	let names = wrap(() =>
		Array.from({ length: localStorage.length }, (_, index) => localStorage.key(index)),
	);
	if (isFailure(names)) return [];
	return names.data.flatMap((name) => slotNamed(name) ?? []).sort((a, b) => a - b);
}

/** Whether the browser has room for one more game, however much it grows. Nothing stays written. */
export function hasRoom(): boolean {
	let fits = isSuccess(wrap(() => localStorage.setItem(TRIAL_KEY, "0".repeat(GROWN))));
	wrap(() => localStorage.removeItem(TRIAL_KEY));
	return fits;
}

/** A game as a place holds it, or as the page has it while the browser keeps nothing. */
export interface KeptGame extends Pick<Save, "seed" | "look" | "trip"> {
	progress: Progress;
}

/**
 * What a place holds: a game, nothing, one from a later version of the game, or something nobody can read,
 * which stays until the player deletes it. A game whose only life ended leaves its place free.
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
	let kept = wrap(() => localStorage.getItem(keyOf(slot)));
	if (isFailure(kept) || kept.data === null) return null;
	if (isFromLater(kept.data)) return "newer";
	let saved = await readSave(kept.data);
	if (isFailure(saved)) return "broken";
	return isAlive(saved.data.progress.world) ? saved.data : null;
}

/** Writes a game in a place, answering whether the browser kept it. */
export function writeSlot(slot: Slot, game: string): boolean {
	return isSuccess(wrap(() => localStorage.setItem(keyOf(slot), game)));
}

/** Leaves a place free. */
export function eraseSlot(slot: Slot): void {
	wrap(() => localStorage.removeItem(keyOf(slot)));
}

/** The place as a number the page wrote, or null for anything else. */
export function slotOf(text: string | null | undefined): Slot | null {
	return /^[1-9]\d*$/.test(text ?? "") ? Number(text) : null;
}

/** The place played last on this browser, which is the first one until another is played. */
export function lastSlot(): Slot {
	let kept = wrap(() => localStorage.getItem(LAST_KEY));
	return slotOf(isSuccess(kept) ? kept.data : null) ?? FIRST;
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
