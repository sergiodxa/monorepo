/**
 * A bell to hang in the town, whose `1`, `2` and `3` take the hues of each one of its set.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../tileset";
import { TOWN_PALETTE } from "../palette";

/** A bell to hang in the town, whose `1`, `2` and `3` take the hues of each one of its set. */
export const BELL: Bitmap = drawn(
	[
		".......00.......",
		".......0F.......",
		".......0F.......",
		"......0000......",
		".....012230.....",
		"....01222230....",
		"....01222230....",
		"....01222230....",
		"...0122222330...",
		"...0122222330...",
		"..012222223330..",
		"..000000000000..",
		"......0vw0......",
		".......00.......",
	],
	TOWN_PALETTE,
);
