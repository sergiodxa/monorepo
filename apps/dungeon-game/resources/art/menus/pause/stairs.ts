/**
 * The stairs beside the deepest floor of the playthrough.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { PAUSE_COLORS } from "./colors";

/** Steps down to the right. */
export const STAIRS = Bitmap.parse(
	[
		"oooo......",
		"osso......",
		"oggooo....",
		"ommsso....",
		"ommggooo..",
		"ommmmsso..",
		"ommmmggooo",
		"ommmmmmsso",
		"ommmmmmggo",
		"oooooooooo",
	],
	{ palettes: PAUSE_COLORS },
);
