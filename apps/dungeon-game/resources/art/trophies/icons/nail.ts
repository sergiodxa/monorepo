/**
 * The icon of the nail of Talos, in the colors it has in a hand.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { EDGE } from "../../icon-lines";
import { BRONZE } from "../colors";

/** The nail, from corner to corner. */
export const NAIL_ICON = Bitmap.parse(
	[
		"..............oo",
		".............oxo",
		"............oxo.",
		"...........oxyo.",
		"..........obxo..",
		".........obxAo..",
		"........obaAo...",
		".......obaAo....",
		"......obaAo.....",
		".....obaAo......",
		".oo.obaAo.......",
		"obaobaAo........",
		"obbaaAo.........",
		".obbaao.........",
		"..oobaAo........",
		"....ooo.........",
	],
	{ palettes: { default: { ...BRONZE, o: EDGE } } },
);
