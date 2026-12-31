/**
 * The arrow at the sides of the row of styles.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { GOLD } from "./gold";

/** The arrow to the next style; turned around, it leads to the last one. */
export const BESIDE = Bitmap.parse(
	[
		"oooo.......",
		"owwoo......",
		"owggoo.....",
		"oowggoo....",
		".oowggoo...",
		"..oowggoo..",
		"...oowggoo.",
		"....oowggo.",
		"...oodggoo.",
		"..oodggoo..",
		".oodggoo...",
		"oodggoo....",
		"odggoo.....",
		"oddoo......",
		"oooo.......",
	],
	{ palettes: GOLD },
);
