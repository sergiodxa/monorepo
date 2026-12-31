/**
 * The icon of the spell named spark, for its slot and the menus.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { LIGHTNING_ICONS } from "./colors";

/** The icon of the spell named spark. */
export const SPARK = Bitmap.parse(
	[
		"................",
		".......oo.......",
		"......oyyo......",
		"......oyyo......",
		"..oo..oyyo..oo..",
		"..oyooywwyooyo..",
		"...oyywwwwyyo...",
		".oooywwwwwwyooo.",
		"oyyyywwwwwwyyyyo",
		".oooywwwwwwyooo.",
		"...oyywwwwyyo...",
		"..oyooywwyooyo..",
		"..oo..oyyo..oo..",
		"......oyyo......",
		".......oo.......",
		"................",
	],
	{ palettes: LIGHTNING_ICONS },
);
