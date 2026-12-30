/**
 * What the character feels on coming to a floor that holds something out of the ordinary: that there is something,
 * and never where. It is felt once for each floor of a trip, and only about what nobody has told them of.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Foe, Progress, Room } from "./types";

import { isWanderer } from "./foes/wanderers";
import { isKing } from "./kings/kinds";
import { isOutbreakHere } from "./stirring";
import { isSanctuary } from "./world/geometry";

/** What can be felt on a floor, from what weighs most to what weighs least: only the first one is told. */
export const FOREBODINGS = [
	"king",
	"wanderer",
	"outbreak",
	"sanctuary",
	"animal",
	"horde",
] as const;

/** One of the things that can be felt on a floor. */
export type Foreboding = (typeof FOREBODINGS)[number];

/** Whether somebody who is no enemy from an earlier fall stands in a room of the floor. */
function holds(rooms: ReadonlyArray<Room>, is: (foe: Foe) => boolean): boolean {
	return rooms.some(({ foes }) => foes.some((foe) => foe.rival === undefined && is(foe)));
}

/** Whether the floor has a sanctuary the map does not mark yet, with a circle that still answers. */
function isCalling(rooms: ReadonlyArray<Room>): boolean {
	return rooms
		.filter((room) => isSanctuary(room) && room.known !== true)
		.some(({ world }) => world?.fixtures.some(({ kind, used }) => kind === "circle" && !used));
}

/**
 * What is felt on a floor as it was just made, or null for a common one. What an adventurer, a letter or the Guild
 * told stays unsaid, and so does a sanctuary the character has been in. A horde is felt on the first visit to its
 * floor alone, since every hall has one each day.
 */
export function forebodingOn(
	{ deepest, economy, mounts }: Pick<Progress, "deepest" | "economy" | "mounts">,
	{ floor, rooms }: { floor: number; rooms: ReadonlyArray<Room> },
): Foreboding | null {
	let told = economy.stirrings.filter((one) => one.floor === floor && one.isKnown);
	let isTold = (what: Foreboding) => told.some(({ kind }) => kind === what);
	let isHere: Readonly<Record<Foreboding, () => boolean>> = {
		king: () => holds(rooms, ({ species }) => isKing(species)),
		wanderer: () => holds(rooms, ({ species }) => isWanderer(species)),
		outbreak: () => isOutbreakHere(rooms),
		sanctuary: () => isCalling(rooms),
		animal: () => mounts.waiting.some((one) => one.floor === floor),
		horde: () => floor > deepest && rooms.some(({ horde }) => horde !== undefined),
	};
	return FOREBODINGS.find((one) => isHere[one]() && !isTold(one)) ?? null;
}
