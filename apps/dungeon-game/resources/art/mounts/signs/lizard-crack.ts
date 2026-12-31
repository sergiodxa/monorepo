/**
 * The crack a lizard lives in, on the floor.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

/** The crack. */
export const CRACK = Bitmap.parse(
	[
		".......dd.........dd....",
		"....ddooooddddddoooodd..",
		"..ddoooooooooooooooooodd",
		"dooooooooooooooooooood..",
		".ddooooooooooooooooodd..",
		"...ddddoooooooooodd.....",
		".......ddddooddd........",
	],
	{
		palettes: { default: { hole: "#0c0a14", edge: "#3a3448" } },
		keys: { o: "hole", d: "edge" },
	},
);
