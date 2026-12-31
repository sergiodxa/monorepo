/**
 * The sign of foes that talk to each other.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";
import { Sprite } from "@sdxc/pixel-art/sprite";

import { PASTIME_COLORS } from "./colors";

/** What is said without words that anybody else would understand, one point more each time. */
export const TALK = new Sprite({
	frames: {
		one: Bitmap.parse(
			[
				".oooooooooooooooooo.",
				"osssssssssssssssssso",
				"osssssssssssssssssso",
				"ossoooosssssssssssso",
				"ossoooosssssssssssso",
				"ossoooosssssssssssso",
				"ossoooosssssssssssso",
				"osssssssssssssssssso",
				"osssssssssssssssssso",
				".ooooossssooooooooo.",
				".....ossso..........",
				".....osso...........",
				"......oo............",
			],
			{ palettes: PASTIME_COLORS },
		),
		two: Bitmap.parse(
			[
				".oooooooooooooooooo.",
				"osssssssssssssssssso",
				"osssssssssssssssssso",
				"ossoooosoooossssssso",
				"ossoooosoooossssssso",
				"ossoooosoooossssssso",
				"ossoooosoooossssssso",
				"osssssssssssssssssso",
				"osssssssssssssssssso",
				".ooooossssooooooooo.",
				".....ossso..........",
				".....osso...........",
				"......oo............",
			],
			{ palettes: PASTIME_COLORS },
		),
		three: Bitmap.parse(
			[
				".oooooooooooooooooo.",
				"osssssssssssssssssso",
				"osssssssssssssssssso",
				"ossoooosoooosoooosso",
				"ossoooosoooosoooosso",
				"ossoooosoooosoooosso",
				"ossoooosoooosoooosso",
				"osssssssssssssssssso",
				"osssssssssssssssssso",
				".ooooossssooooooooo.",
				".....ossso..........",
				".....osso...........",
				"......oo............",
			],
			{ palettes: PASTIME_COLORS },
		),
	},
});
