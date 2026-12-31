/**
 * The food of the foes that eat what grows.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { PASTIME_COLORS } from "./colors";

/** Leaves and a root, for whoever does not eat meat. */
export const GREENS = Bitmap.parse(
	[
		".....oo..ooo....",
		"....oggoogggo...",
		"..ooogGgggGgoo..",
		".oggggGGgGggggo.",
		"oggGGGgGGGGGggo.",
		".ooohhhmmmhhoo..",
		"...oommmmmoo....",
		".....ooooo......",
	],
	{ palettes: PASTIME_COLORS },
);
