/**
 * The stone somebody of the town asked for.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { ASKED_COLORS } from "./colors";

/** A stone with something written on it. */
export const STONE = Bitmap.parse(
	[
		"..oooooooo..",
		".ossssssSSo.",
		"osSSssSSsSSo",
		"osssssssssSo",
		"osSSssSSssSo",
		"osssssssssSo",
		"osSSssSSsSSo",
		"oSSSSSSSSSSo",
		".oooooooooo.",
	],
	{ palettes: ASKED_COLORS },
);
