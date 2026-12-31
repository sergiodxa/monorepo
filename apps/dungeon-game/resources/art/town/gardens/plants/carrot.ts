/**
 * A carrot that shows out of the soil.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../../tileset";
import { TOWN_PALETTE } from "../../palette";

/** A carrot that shows out of the soil. */
export const CARROT: Bitmap = drawn(
	[
		"..I..I.I...",
		".JI.JI.IJ..",
		"..JI.IJJ...",
		"K..JIIJ..K.",
		".KJ.IJ.JK..",
		"..KJJJJK...",
		"...LxxL....",
		"...yxxy....",
		"....yy.....",
	],
	TOWN_PALETTE,
);
