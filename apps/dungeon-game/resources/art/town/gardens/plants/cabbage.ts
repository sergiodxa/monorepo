/**
 * A cabbage, small enough to walk among.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../../tileset";
import { TOWN_PALETTE } from "../../palette";

/** A cabbage, small enough to walk among. */
export const CABBAGE: Bitmap = drawn(
	[
		"...LLLLL...",
		".LLJIIJJLL.",
		"LJJIaaIJJKL",
		"LJIaIIaIJKL",
		"LJIaJaIIJKL",
		"LKJIIIIJKKL",
		"LKJJIJJJKLL",
		".LKKKKKKLL.",
		"..LLLLLLL..",
	],
	TOWN_PALETTE,
);
