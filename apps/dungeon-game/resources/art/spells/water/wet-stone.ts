/**
 * The colors of water with those of the rocks the cyclops throws. Shared by the animations of the magic of
 * water.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { WATER } from "../effect";

/** The colors of water with those of the rocks the cyclops throws. */
export const WET_STONE = {
	...WATER,
	e: "#d8d0c0",
	r: "#989088",
	R: "#605c68",
} as const;
