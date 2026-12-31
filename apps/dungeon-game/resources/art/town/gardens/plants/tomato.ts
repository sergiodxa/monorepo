/**
 * A tomato plant.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../../tileset";
import { TOWN_PALETTE } from "../../palette";

/** A tomato plant. */
export const TOMATO: Bitmap = drawn(
	[
		"....JJ.....",
		"..JJIIJJ...",
		".JI33JIIJ..",
		".J3Q3JJ33J.",
		"JI333I3Q3J.",
		"JJI3JJ333K.",
		".K33JIJJK..",
		".K3Q3JKKL..",
		"..LFLLFL...",
		"...F..F....",
	],
	TOWN_PALETTE,
);
