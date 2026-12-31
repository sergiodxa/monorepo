/**
 * A paper lantern, lit, by its upper left corner.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../../tileset";
import { PALETTE } from "../palette";

/** A paper lantern, lit, by its upper left corner. */
export const LANTERN: Bitmap = drawn(
	[
		"..0000..",
		".032230.",
		"03211230",
		"02311320",
		"03211230",
		"02311320",
		"03211230",
		".032230.",
		"..0000..",
		"...TT...",
		"...VV...",
	],
	PALETTE,
);
