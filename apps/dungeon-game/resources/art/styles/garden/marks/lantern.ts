/**
 * A lantern flower on its stem, whose cup holds the light.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../../tileset";
import { PALETTE } from "../palette";

/** A lantern flower on its stem, whose cup holds the light. */
export const LANTERN: Bitmap = drawn(
	[
		"..00..",
		".0220.",
		"021120",
		"021120",
		"022220",
		".0330.",
		"..M0..",
		"..M...",
		"..Mm..",
		".mM...",
		"..M...",
		"..Mm..",
		"..M...",
	],
	PALETTE,
);
