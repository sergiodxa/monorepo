/**
 * A crown of gold with two stones, from the treasure of Fafnir.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../tileset";

import { TREASURE_COLORS } from "./colors";

/** A crown of gold with two stones, from the treasure of Fafnir. */
export const CROWN: Bitmap = drawn(
	[
		"0....00....0",
		"b0..0ab0..0b",
		"ab00abb000bb",
		"abbaabbabbbc",
		"0abrbbgbbrc0",
		"0abbbbbbbcc0",
		".0000000000.",
	],
	TREASURE_COLORS,
);
