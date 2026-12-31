/**
 * The cap of the mushroom somebody sat under.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../../tileset";
import { FLOOR_COLORS } from "../colors";

/** The cap of the mushroom somebody sat under. */
export const CAP: Bitmap = drawn(
	[
		"..mmmmmmm...",
		".mOOOOOOOm..",
		".mmmmmmmmMmm",
		".mbmbmbmbM.m",
		".mmmmmmmmMmm",
		"..mmmmmmM...",
		"MmmmmmmmmmM.",
		".MMMMMMMMM..",
	],
	FLOOR_COLORS,
);
