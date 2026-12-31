/**
 * The crystal that stands in a line of text.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

/** A crystal small enough to stand between words. */
export const SMALL_CRYSTAL = Bitmap.parse(
	["...oo...", "..owlo..", ".owllmo.", ".owllmo.", ".ollmmo.", ".ollmdo.", "..omdo..", "...oo..."],
	{
		palettes: {
			default: {
				edge: "#1d1626",
				shine: "#ffffff",
				light: "#8fe8ff",
				middle: "#3a9ae0",
				dark: "#2458a8",
			},
		},
		keys: { o: "edge", w: "shine", l: "light", m: "middle", d: "dark" },
	},
);
