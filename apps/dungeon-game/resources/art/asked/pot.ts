/**
 * The pot somebody of the town asked for.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { ASKED_COLORS } from "./colors";

/** A pot with its lid on. */
export const POT = Bitmap.parse(
	[
		".....oo.....",
		"..oooSSooo..",
		".ossssssSSo.",
		".oooooooooo.",
		"oosssssSSSoo",
		"SosssssSSSoS",
		"oosssssSSSoo",
		".osssssSSSo.",
		"..osssSSSo..",
		"...oooooo...",
	],
	{ palettes: ASKED_COLORS },
);
