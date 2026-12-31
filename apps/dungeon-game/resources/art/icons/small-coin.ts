/**
 * The coin that stands in a line of text.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

/** A coin small enough to stand between words. */
export const SMALL_COIN = Bitmap.parse(
	["..oooo..", ".oywwyo.", "oywyyybo", "oywyaybo", "oywyaybo", "oyyyaybo", ".oybbbo.", "..oooo.."],
	{
		palettes: {
			default: {
				edge: "#1d1626",
				shine: "#fff4b8",
				gold: "#ffd050",
				mark: "#b87820",
				shade: "#d89030",
			},
		},
		keys: { o: "edge", w: "shine", y: "gold", a: "mark", b: "shade" },
	},
);
