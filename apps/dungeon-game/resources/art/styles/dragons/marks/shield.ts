/**
 * The shield of somebody who came for the dragon.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../../tileset";
import { PALETTE } from "../palette";

/** The shield of somebody who came for the dragon. */
export const SHIELD: Bitmap = drawn(
	[
		".0000000000.",
		"0MMMMnMMMMM0",
		"0MrrrnrrrrN0",
		"0MrrrrnrrrN0",
		"0MrrPPnPrrN0",
		"0MrrPPPnrrN0",
		"0NrrPPPnrrN0",
		".0NrrrrrnN0.",
		".0NrrrrrNn0.",
		"..0NrrrN00..",
		"...0NNN0....",
		"....000.....",
	],
	PALETTE,
);
