/**
 * The flower somebody of the town asked for.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { ASKED_COLORS } from "./colors";

/** A flower with its root in earth. */
export const FLOWER = Bitmap.parse(
	[
		"...oooo....",
		"..oppppo...",
		".oppyyppo..",
		".oppyYppo..",
		"..oppppo...",
		"...oggo.oo.",
		".oo.ogoogo.",
		"oggoogggo..",
		".ogggGoo...",
		"..oobBoo...",
		"..obbBBo...",
		"...oooo....",
	],
	{ palettes: ASKED_COLORS },
);
