/**
 * What the browser remembers of the playthroughs with only one life: which ones ended, and the last
 * grave of each dungeon. It is kept apart from the saved playthrough, which it outlives.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure, isSuccess, wrap } from "@sdxc/result";

import type { Game } from "~/app/services/game/engine";
import type { Equipment, Gear } from "~/app/services/game/types";
import type { Remains } from "~/app/services/game/world/cemetery";
import type { Cemetery, WorldProgress } from "~/app/services/game/world/types";

import { weaponsOf } from "~/app/services/game/gear";
import { EQUIPMENT } from "~/app/services/game/save";
import { RARITIES } from "~/app/services/game/types";
import { canOpen, emptyCemetery, readCemetery } from "~/app/services/game/world/cemetery";

/** Where the browser keeps it. */
export const GRAVEYARD_KEY = "dungeon-game:cemetery";

/** What the browser has written, or null when it has nothing or keeps nothing. */
function written(): string | null {
	let kept = wrap(() => localStorage.getItem(GRAVEYARD_KEY));
	return isFailure(kept) ? null : kept.data;
}

/** Everyone buried so far. One that cannot be read counts as empty. */
export async function visitGraveyard(): Promise<Cemetery> {
	let read = await readCemetery(written(), EQUIPMENT);
	return isSuccess(read) ? read.data : emptyCemetery();
}

/** Keeps the graveyard, answering whether the browser did. */
export function keepGraveyard(cemetery: Cemetery): boolean {
	return isSuccess(wrap(() => localStorage.setItem(GRAVEYARD_KEY, JSON.stringify(cemetery))));
}

/** The playthroughs that ended, read at once, so another tab that ended one is heard before a save. */
function endedRuns(): string[] {
	let read = wrap(() => JSON.parse(written() ?? "{}") as { ended?: unknown } | null);
	if (isFailure(read) || !Array.isArray(read.data?.ended)) return [];
	return read.data.ended.filter((run): run is string => typeof run === "string");
}

/** Whether a playthrough may still be saved or opened. One from before the strata always may. */
export function isAlive(world: WorldProgress | undefined): boolean {
	return world === undefined || canOpen(world, { graves: [], ended: endedRuns() });
}

/** The one thing worn that stays in the grave: the rarest, and the weapon first among equals. */
export function keepsakeOf(gear: Gear): Equipment | null {
	let { accessory, body, feet, head } = gear;
	let shields = [gear.right, gear.left].filter(
		(piece) => piece !== null && piece.type !== "weapon",
	);
	let worn = [...weaponsOf(gear), ...shields, body, accessory, head, feet].filter(
		(piece) => piece !== null,
	);
	return worn.reduce<Equipment | null>((best, piece) => {
		if (best === null) return piece;
		return RARITIES.indexOf(piece.rarity) > RARITIES.indexOf(best.rarity) ? piece : best;
	}, null);
}

/** What is left of the character where they lie. */
export function remainsOf({ floor, hero, progress, room, rooms, seed }: Game): Remains {
	let { day, gear, god } = progress;
	let { x, y } = hero;
	return { seed, floor, room: rooms.indexOf(room), x, y, god, day, item: keepsakeOf(gear) };
}
