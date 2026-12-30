/**
 * Which air goes with each moment, read from the game alone. Only the floors of the dungeon have one, and
 * it steps back for a fight and before a boss, where what warns of an attack must be all there is.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { StyleId } from "~/app/services/game/world/types";

import { isBoss } from "~/app/services/game/foes/bosses";

import type { Moment } from "../music-mood";

import { AFTERMATH, sceneOf } from "../music-mood";

/** The air of a moment. */
export interface AirMood {
	style: StyleId;
	/** Whether it steps back: its beds sound much lower and nothing else does. */
	isHushed: boolean;
}

/**
 * The air of a moment, or null where there is none: the town, the title and the scenes that end a story
 * or a life. A room from before the world had styles counts as the caves.
 *
 * @param calm What `calmAfter` gives.
 */
export function airOf(
	moment: Moment,
	calm: number,
	{ isCovered }: { isCovered: boolean },
): AirMood | null {
	let { place, room } = moment;
	if (place !== "floor" || isCovered) return null;
	let { before = null, isEnding = false } = sceneOf(moment);
	if (isEnding) return null;
	let isGuarded = before !== null || room.foes.some(({ species }) => isBoss(species));
	return { style: room.world?.style ?? "caves", isHushed: calm < AFTERMATH || isGuarded };
}
