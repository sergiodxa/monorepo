/**
 * A starfish the sea left dry in the den of Leviathan.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../tileset";

import { SHORE_COLORS } from "./colors";

/** A starfish the sea left dry in the den of Leviathan. */
export const STAR: Bitmap = drawn(
	[
		".....00.....",
		"....0cc0....",
		"....0cd0....",
		"00000cd00000",
		"0cccccdcccd0",
		".00ccccdd00.",
		"..0cccddd0..",
		"..0ccd0cd0..",
		".0cd00.0cd0.",
		".000....000.",
	],
	SHORE_COLORS,
);
