/**
 * The icon of the spell named enchanted edge, for its slot and the menus.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { FORGE_ICONS } from "./colors";

/** The icon of the spell named enchanted edge. */
export const ENCHANTED_EDGE = Bitmap.parse(
	[
		"............ooo.",
		"...........offo.",
		"..r.......offro.",
		".........offro..",
		".....f..offro...",
		".......offro....",
		"..o...offro..f..",
		".oro.offro......",
		".orrooffro......",
		"..orrofro....r..",
		"...orrro........",
		"...oborroo......",
		"..obbooorro.....",
		".obBo..oro......",
		".ofo....o...f...",
		"..o.............",
	],
	{ palettes: FORGE_ICONS },
);
