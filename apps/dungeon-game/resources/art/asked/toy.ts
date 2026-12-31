/**
 * The toy somebody of the town asked for.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { ASKED_COLORS } from "./colors";

/** A toy of wood and cloth. */
export const TOY = Bitmap.parse(
	[
		"...ooooo...",
		"..obbbbBo..",
		"..oboboBo..",
		"..obbbbBo..",
		".oorrrRooo.",
		"obborrRosso",
		"obBorrRosSo",
		".oobbbBosSo",
		"..oboBo.oo.",
		"..oboBo....",
		"..ooooo....",
	],
	{ palettes: ASKED_COLORS },
);
