/**
 * The disc of the Discobolus by its rim. It is thin enough to look like something else from the side, which is how
 * it is seen at rest.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { OUTLINE, PIECE_COLORS } from "../colors";

/** The disc of the Discobolus by its rim, as it hangs from the hand of someone who walks to a side. */
export const DISCOBOLUS_RIM = Bitmap.parse(
	[
		"..o..",
		".oGo.",
		".oGo.",
		"obGao",
		"obGao",
		"obGao",
		"obGAo",
		"oaGAo",
		".oGo.",
		".oGo.",
		"..o..",
	],
	{ palettes: { default: { o: OUTLINE, ...PIECE_COLORS.discobolus } } },
);
