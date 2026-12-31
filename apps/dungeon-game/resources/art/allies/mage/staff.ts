/**
 * The staff the mage holds, with a small skull at its top.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { ALLY_COLORS } from "../bones";

/** The staff. */
export const STAFF = Bitmap.parse(
	[
		".ooo.",
		"obbBo",
		"oeoeo",
		"obbBo",
		".obo.",
		".oho.",
		".oho.",
		".oho.",
		".oho.",
		".oho.",
		".oho.",
		".oho.",
		".oho.",
		".oho.",
		".oho.",
		".oho.",
		".ooo.",
	],
	{ palettes: ALLY_COLORS },
);
