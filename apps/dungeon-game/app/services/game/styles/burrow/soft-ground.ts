/**
 * The soft ground of the burrow: earth that the ones who live there dug under. It cracks while somebody stands on
 * it, gives way a moment later, and leaves a hole that wounds nobody again on that trip.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { SeededRandom } from "@sdxc/random";

import type { Vector } from "../../types";
import type { Patches } from "../crypt/patches";
import type { Laying } from "../style";

import { TILE } from "../../world/geometry";
import { layPatches } from "../crypt/patches";

/**
 * The soft ground: the share of rooms with some, the seconds it holds somebody for, those between its giving way
 * and the blow, how far the earth goes, its power on the first floor, the share of it foes take, the seconds it slows
 * for, and the share of their speed anybody keeps inside of a hole.
 */
export const SOFT_GROUND = {
	chance: 0.85,
	holds: 0.55,
	falls: 0.45,
	radius: 13,
	power: 0.7,
	foes: 1,
	slows: 1.6,
	hole: 0.7,
} as const;

/** How many patches a room gets and how large they are, in tiles. */
const SIZES = { count: [3, 5], wide: [1, 2], tall: [1, 1], fewest: 6 } as const;

/** Lays the soft ground of a room, or null where there is no place for it. */
export function laySoftGround(room: Laying, random: SeededRandom): Patches | null {
	return random.bool(SOFT_GROUND.chance) ? layPatches(room, random, SIZES) : null;
}

/** The number of the tile under a point, counting along the rows, which is what a room keeps of each hole. */
export function tileUnder({ rows }: Patches, { x, y }: Vector): number {
	return Math.floor(y / TILE) * rows[0]!.length + Math.floor(x / TILE);
}

/** The middle of a tile by its number. */
export function middleOf({ rows }: Patches, tile: number): Vector {
	let columns = rows[0]!.length;
	return {
		x: ((tile % columns) + 0.5) * TILE,
		y: (Math.floor(tile / columns) + 0.5) * TILE,
	};
}
