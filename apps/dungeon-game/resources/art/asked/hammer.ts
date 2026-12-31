/**
 * The hammer somebody of the town asked for.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { ASKED_COLORS } from "./colors";

/** A hammer. */
export const HAMMER = Bitmap.parse(
	[
		"...oooo.....",
		"..osssSo....",
		".osssSSo....",
		"osssSSobo...",
		"osSSSobBBo..",
		".oSSo.obBBo.",
		"..oo...obBBo",
		"........obBo",
		".........oo.",
	],
	{ palettes: ASKED_COLORS },
);
