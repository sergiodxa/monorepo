/**
 * The snowflake of the Snow Queen, which resists ice: six points of clear ice around a heart as bright as
 * snow.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { EDGE } from "../../../icon-lines";

/** The colors both drawings share, with the outline of the shield in a hand. */
const COLORS = {
	o: "#183060",
	w: "#ffffff",
	b: "#98e0ff",
	c: "#48a8f0",
};

/** The snowflake as the character holds it, from the front. */
export const SNOWFLAKE_SHIELD = Bitmap.parse(
	[
		"....oo....",
		"oo.owwo.oo",
		"owoobboowo",
		"oobcwwcboo",
		".ocwbbwco.",
		".ocwbbwco.",
		"oobcwwcboo",
		"owoobboowo",
		"oo.owwo.oo",
		"....oo....",
	],
	{ palettes: { default: COLORS } },
);

/** The icon of the snowflake, with small branches on its six points. */
export const SNOWFLAKE_SHIELD_ICON = Bitmap.parse(
	[
		".......oo.......",
		"......owwo......",
		".oo..oowwoo..oo.",
		"owwoobowwoboowwo",
		"owbwoobwwboowbwo",
		".oobwobccbowboo.",
		"..owbwccccwbwo..",
		"...obccwwccbo...",
		"...obccwwccbo...",
		"..owbwccccwbwo..",
		".oobwobccbowboo.",
		"owbwoobwwboowbwo",
		"owwoobowwoboowwo",
		".oo..oowwoo..oo.",
		"......owwo......",
		".......oo.......",
	],
	{ palettes: { default: { ...COLORS, o: EDGE } } },
);
