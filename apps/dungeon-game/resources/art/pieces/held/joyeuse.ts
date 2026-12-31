/**
 * The sword Joyeuse in a hand, which takes it where it would take any other of its kind. Its icon shares its
 * colors.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { OUTLINE, PIECE_COLORS } from "../colors";

/** Joyeuse: a wide blade that changes color thirty times a day, between a guard and a pommel of gold. */
export const JOYEUSE = Bitmap.parse(
	[
		"....o....",
		"...owo...",
		"..owvVo..",
		".owwvVVo.",
		".owwvVVo.",
		".owwrRRo.",
		".owwrRRo.",
		".owwrRRo.",
		".owwyYYo.",
		".owwyYYo.",
		".owwtTTo.",
		".owwtTTo.",
		".owwtTTo.",
		"oowwtTToo",
		"ogggggGGo",
		"oGooqooGo",
		"...oko...",
		"...oKo...",
		"...oko...",
		"..ogGGo..",
		"..oGqGo..",
		"...ooo...",
	],
	{ palettes: { default: { o: OUTLINE, ...PIECE_COLORS.joyeuse } } },
);
