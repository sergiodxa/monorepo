/**
 * The deep snow of the lair: it swallows the noise of whoever walks, runs or fights on it, so a foe that looks the
 * other way takes longer to turn around.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { SeededRandom } from "@sdxc/random";

import type { Patches } from "../crypt/patches";
import type { Laying } from "../style";

import { layPatches } from "../crypt/patches";

/** How many rooms have deep snow, and the share of the noise of a step or a blow that comes out of it. */
export const DEEP_SNOW = { chance: 0.8, noise: 0.35 } as const;

/** How the snow lies in a room, in tiles. */
const SIZES = { count: [2, 4], wide: [2, 4], tall: [1, 3], fewest: 10 } as const;

/** Lays the deep snow of a room, in the rooms that have some. */
export function laySnow(room: Laying, random: SeededRandom): Patches | null {
	return random.bool(DEEP_SNOW.chance) ? layPatches(room, random, SIZES) : null;
}
