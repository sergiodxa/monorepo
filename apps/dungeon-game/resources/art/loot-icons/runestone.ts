/**
 * The icon of the runestone that casts spells, in every metal.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { outline } from "../icon-lines";

import { FOCUS_ICONS } from "./focus-colors";

/** A standing stone with a rune cut in it that shines like the crystal of its metal. */
export const RUNESTONE = Bitmap.parse(
	outline([
		"................",
		".....eeeerr.....",
		"...eeeeeerrrR...",
		"...eeexerrrrR...",
		"..eeeexxerrrRR..",
		"..eeeexexrrrRR..",
		"..eeeexrexrrRR..",
		"..eeeexrxrrrRR..",
		"..eeeexxrrrrRR..",
		"..eeerxrrrrrRR..",
		"..eeerxrrrrRRR..",
		"..eerryrrrrRRR..",
		"..rrrrzrrrRRRR..",
		"...rrrrrrRRRR...",
		"....RRRRRRRR....",
		"................",
	]),
	{ palettes: FOCUS_ICONS },
);
