/**
 * The dagger, the shortest of the blades, with a guard as wide as the hand. It is drawn as a hand holds it, point
 * up, once for every metal: each one is a palette of the same bitmap.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { METAL_PALETTES } from "./palettes";

/** The dagger, in iron as it is. */
export const DAGGER = Bitmap.parse(
	["..o..", ".obo.", ".obo.", ".oao.", ".oAo.", "ogrgo", ".oko.", ".oKo.", "..o.."],
	{ palettes: METAL_PALETTES },
);
