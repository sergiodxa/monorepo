/**
 * The scowl of the Cactus: creases while it waits, and eyes and teeth once it does not.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";
import { Sprite } from "@sdxc/pixel-art/sprite";

import { only } from "../../../creatures/figure";

import { PLANT } from "./colors";

/** The colors of the plant. */
const PALETTES = only(PLANT);

/** The scowl, by what the plant is up to. */
export const FACE = new Sprite({
	frames: {
		waiting: Bitmap.parse(
			["........", ".c....c.", "..c..c..", "........", "...cc...", "..c..c.."],
			{ palettes: PALETTES },
		),
		walking: Bitmap.parse(
			["........", ".o....o.", "..o..o..", "........", "...oo...", "..o..o.."],
			{ palettes: PALETTES },
		),
		hurt: Bitmap.parse(["........", "o.o..o.o", ".o....o.", "o.o..o.o", "...oo...", "........"], {
			palettes: PALETTES,
		}),
		tired: Bitmap.parse(["........", "........", "ooo..ooo", "........", "...oo...", "..orro.."], {
			palettes: PALETTES,
		}),
		fighting: Bitmap.parse(
			["oo....oo", "xoo..oox", "xx....xx", "........", ".oooooo.", ".owowow."],
			{ palettes: PALETTES },
		),
	},
});
