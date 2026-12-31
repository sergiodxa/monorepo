/**
 * The pot on the sign of the kitchen.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../../tileset";
import { TOWN_PALETTE } from "../../palette";

/** The pot on the sign of the kitchen. */
export const POT: Bitmap = drawn(
	[
		"...0..0...",
		"..0..0....",
		"...0..0...",
		".00000000.",
		"0667777880",
		".06777780.",
		".06777780.",
		"..000000..",
	],
	TOWN_PALETTE,
);
