/**
 * A jar with fireflies on a peg of the wall.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../../tileset";
import { PALETTE } from "../palette";

/** A jar with fireflies on a peg of the wall. */
export const JAR: Bitmap = drawn(
	[
		"..000..",
		".0TTT0.",
		"..000..",
		".03330.",
		"0321230",
		"0211120",
		"0321230",
		"0233320",
		".00000.",
	],
	PALETTE,
);
