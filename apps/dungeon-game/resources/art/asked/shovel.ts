/**
 * The shovel somebody of the town asked for.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { ASKED_COLORS } from "./colors";

/** A shovel, its blade down. */
export const SHOVEL = Bitmap.parse(
	[
		".........ooo",
		"........obBo",
		"........oobo",
		".......obBoo",
		"......obBo..",
		".....obBo...",
		"..oo.oBo....",
		".osso.o.....",
		"osssSoo.....",
		"osssSSo.....",
		"osSSSo......",
		".oooo.......",
	],
	{ palettes: ASKED_COLORS },
);
