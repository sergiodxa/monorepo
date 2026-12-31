/**
 * The head of a cobra with its hood open, from the front.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../../tileset";
import { PALETTE } from "../palette";

/** The head of a cobra with its hood open, from the front. */
export const COBRA: Bitmap = drawn(
	[
		"...000000...",
		"..0TTTTTU0..",
		".0TTUUUUVV0.",
		"0TTRUUUURVV0",
		"0TURUUUURUV0",
		"0TUUUUUUUUV0",
		"0TUTUUUUUUV0",
		".0TUTTUUUV0.",
		".0TUTTUUVV0.",
		"..0TUTUVV0..",
		"..0TTTUVV0..",
		"...0TTUV0...",
		"...0TTUV0...",
	],
	PALETTE,
);
