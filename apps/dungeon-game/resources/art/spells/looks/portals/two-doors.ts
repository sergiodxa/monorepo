/**
 * The icon of the spell named two doors, for its slot and the menus.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { PORTAL_ICONS } from "./colors";

/** The icon of the spell named two doors. */
export const TWO_DOORS = Bitmap.parse(
	[
		"..oooo....oooo..",
		".obbbbo..oyyyyo.",
		"obbnnbboyyynnyyo",
		"obnnnnBooynnnnYo",
		"obnwnnBooynnnnYo",
		"obnnnnBooynnwnYo",
		"obnnnnoooonnnnYo",
		"obnnoowwwwoonnYo",
		"obnowwwwwwwwonYo",
		"obnnoowwwwoonnYo",
		"obnnnnoooonnnnYo",
		"obnnwnBooynwnnYo",
		"obnnnnBooynnnnYo",
		"obBnnBBooYynnYYo",
		".oBBBBo..oYYYYo.",
		"..oooo....oooo..",
	],
	{ palettes: PORTAL_ICONS },
);
