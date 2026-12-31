/**
 * The star under a shelf of the bookcase.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { GOLD } from "./gold";

/** The mark of a branch with its four spells got. */
export const COMPLETE = Bitmap.parse(["..w..", ".wgg.", "wgggd", ".ggd.", "..d.."], {
	palettes: GOLD,
});
