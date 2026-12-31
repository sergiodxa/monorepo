/**
 * Tulips in a bed.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../../tileset";
import { TOWN_PALETTE } from "../../palette";

/** Tulips in a bed. */
export const TULIP: Bitmap = drawn(
	[
		"..Q.....Q..",
		".Q3Q...Q3Q.",
		".333.Q.333.",
		"..J.Q3Q.J..",
		"..JJ333JJ..",
		".IJJ.J.JJI.",
		"..KJJJJJK..",
		"...KKKKK...",
	],
	TOWN_PALETTE,
);
