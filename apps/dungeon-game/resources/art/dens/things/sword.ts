/**
 * A sword with a hilt of gold, from the treasure of Fafnir.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../tileset";

import { TREASURE_COLORS } from "./colors";

/** A sword with a hilt of gold, from the treasure of Fafnir. */
export const SWORD: Bitmap = drawn(
	[
		"............00..........",
		"...........0bb0.........",
		"0000000000000b0000......",
		"0wwwwwwwwwww0b0rrr00000.",
		"0vvvvvvvvvvv0b0rrr0abb0.",
		"0000000000000b000000000.",
		"...........0bb0.........",
		"............00..........",
	],
	TREASURE_COLORS,
);
