/**
 * A rune that burns in the wall.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../../tileset";
import { PALETTE } from "../palette";

/** A rune that burns in the wall. */
export const RUNE: Bitmap = drawn(
	[
		"..r33r..",
		".r3223r.",
		"r32..23r",
		"r3....3r",
		"r322223r",
		".r3223r.",
		"..r22r..",
		"..r33r..",
		"...rr...",
	],
	PALETTE,
);
