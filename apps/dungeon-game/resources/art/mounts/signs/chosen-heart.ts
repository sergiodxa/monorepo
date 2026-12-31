/**
 * The heart over the animal that comes along, and over one that gained another life.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

/** The heart. */
export const CHOSEN = Bitmap.parse(
	[
		".oo...oo.",
		"oaao.obbo",
		"oabbobbbo",
		"obbbbbbco",
		".obbbbco.",
		"..obbco..",
		"...oco...",
		"....o....",
	],
	{
		palettes: { default: { edge: "#241420", light: "#ffb0a8", red: "#e84838", shade: "#a82c38" } },
		keys: { o: "edge", a: "light", b: "red", c: "shade" },
	},
);
