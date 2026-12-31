/**
 * The walk of the warrior: a skull with a plume over a tabard.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { ALLY_COLORS, SKULL, walking } from "../bones";

/** The plume. */
const PLUME = Bitmap.parse(["......ottTo.....", ".....ottttTo...."], { palettes: ALLY_COLORS });

/** The neck and the tabard. */
const TABARD = Bitmap.parse(
	[
		"......obbo......",
		"...oottttTToo...",
		"..obottttTToBo..",
		"..obottwwTToBo..",
		"..obottttTToBo..",
		"...oottttTToo...",
		"....ottttTTo....",
	],
	{ palettes: ALLY_COLORS },
);

/** Everything over the shins. */
const BODY = new Bitmap({ width: 16, height: 20, palettes: ALLY_COLORS })
	.stamp(PLUME, 0, 0)
	.stamp(SKULL, 0, 2)
	.stamp(TABARD, 0, 13);

/** The four frames of its walk. */
export const FRAMES = walking(BODY);
