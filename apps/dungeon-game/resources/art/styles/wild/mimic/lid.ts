/**
 * The lid of a chest shut, from the front. One of the pieces of the mimic.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { only } from "../../../creatures/figure";

import { COLORS } from "./colors";

/** The lid of a chest shut, from the front. */
export const LID = Bitmap.parse(
	[
		".oooooooooooooooo.",
		"olmMaaaaaaaaaalmMo",
		"olmMaaaaaaaaaalmMo",
		"olmMbbbbbbbbbblmMo",
		"olmMDDDDDDDDDDlmMo",
		"olmMaaaaaaaaaalmMo",
		"olmMccccccccccmmMo",
		"olmMccccccccccmmMo",
		"oooooooooooooooooo",
	],
	{ palettes: only(COLORS) },
);

/** What is over the wood of the lid, for one that stands open and shows more of it. */
export const LID_TOP = LID.crop({ x: 0, y: 0, width: LID.width, height: 4 });

/** One row of the wood of the lid. */
export const LID_WOOD = LID.crop({ x: 0, y: 3, width: LID.width, height: 1 });

/** What is under the wood of the lid. */
export const LID_FOOT = LID.crop({ x: 0, y: 4, width: LID.width, height: LID.height - 4 });
