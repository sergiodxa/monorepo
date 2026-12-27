/**
 * The clear ice of the crypt, with the old kings under it: whoever rolls or charges over it goes farther than
 * they meant to, and so does whatever comes at them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { SeededRandom } from "@sdxc/random";

import type { Laying } from "../style";

import type { Patches } from "./patches";

import { layPatches } from "./patches";

/** How many rooms have clear ice, and how much farther a roll or a charge goes on it. */
export const CLEAR_ICE = { chance: 0.8, slide: 1.6 } as const;

/** How the ice lies in a room, in tiles. */
const SIZES = { count: [2, 3], wide: [2, 4], tall: [1, 2], fewest: 8 } as const;

/** Lays the clear ice of a room, in the rooms that have some. */
export function layIce(room: Laying, random: SeededRandom): Patches | null {
	return random.bool(CLEAR_ICE.chance) ? layPatches(room, random, SIZES) : null;
}
