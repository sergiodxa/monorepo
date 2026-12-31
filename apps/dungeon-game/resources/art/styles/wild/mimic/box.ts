/**
 * The box of a chest, from the front. One of the pieces of the mimic.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { only } from "../../../creatures/figure";

import { COLORS } from "./colors";

/** The box of a chest, from the front. */
export const BOX = Bitmap.parse(
	[
		"olmMaaaaaaaaaalmMo",
		"olmMbbbbbbbbbblmMo",
		"olmMDDDDDDDDDDlmMo",
		"olmMbbbbbbbbbblmMo",
		"olmMDDDDDDDDDDlmMo",
		"olmMbbbbbbbbbblmMo",
		"olmMccccccccccmmMo",
		"oooooooooooooooooo",
	],
	{ palettes: only(COLORS) },
);
