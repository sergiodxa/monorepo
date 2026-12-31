/**
 * A feather caught between the sticks.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../../tileset";
import { PALETTE } from "../palette";

/** A feather caught between the sticks. */
export const FEATHER: Bitmap = drawn(
	[
		".....00.",
		"...00W0.",
		"..0WWw0.",
		".0WWwv0.",
		".0Wwv0..",
		"0Wwv0...",
		"0wv0....",
		"0v0.....",
		"00......",
	],
	PALETTE,
);
