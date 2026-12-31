/**
 * A gem of the treasure of Fafnir, with the colors of a ruby, an emerald and a sapphire.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

/** A gem of the treasure of Fafnir, with the colors of a ruby, an emerald and a sapphire. */
export const GEM = Bitmap.parse(
	["..000..", ".0xyy0.", "0xxyyz0", "0xyyzz0", ".0yzz0.", "..0z0..", "...0..."],
	{
		palettes: {
			default: { edge: "#200c24", light: "#ffb0c0", body: "#dc3c5c", shadow: "#801c44" },
			emerald: { edge: "#0c1c24", light: "#b8ffd8", body: "#34b478", shadow: "#14604c" },
			sapphire: { edge: "#0c1034", light: "#c0e0ff", body: "#4084e0", shadow: "#1c3c94" },
		},
		keys: { 0: "edge", x: "light", y: "body", z: "shadow" },
	},
);
