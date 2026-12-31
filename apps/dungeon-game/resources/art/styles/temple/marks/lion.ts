/**
 * A lion that walks along the wall, raised over the bricks in gold and cream.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../../tileset";
import { PALETTE } from "../palette";

/** A lion that walks along the wall, raised over the bricks in gold and cream. */
export const LION: Bitmap = drawn(
	[
		"..................WWWW..",
		".................UWWWWW.",
		"T...............UUUWW0WW",
		"TT..............UUUUWWWW",
		".T......TTTTTTTUUUUUWWVV",
		".TT...TTTTTTTTTUUUUUUVV.",
		"..TTTTTTTTTTTTTTUUUUU...",
		"...TTTTTTTTTTTTTUUUU....",
		"...TTTTTTTTTTTTTTUU.....",
		"...TTTVVVVVVTTTTTT......",
		"...TTV......VTTVTT......",
		"..TTV........TT.VTT.....",
		"..TV.........TV..VT.....",
		".TT..........TT...TT....",
		".VVV.........VVV..VVV...",
	],
	PALETTE,
);
