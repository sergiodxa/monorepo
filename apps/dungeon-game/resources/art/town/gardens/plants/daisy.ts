/**
 * Daisies in a bed.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../../tileset";
import { TOWN_PALETTE } from "../../palette";

/** Daisies in a bed. */
export const DAISY: Bitmap = drawn(
	[
		".R.R...R.R.",
		"..v..R..v..",
		".R.RR.RR.R.",
		"..J.RvR.J..",
		"..JJ.R.JJ..",
		".IJJ.J.JJI.",
		"..KJJJJJK..",
		"...KKKKK...",
	],
	TOWN_PALETTE,
);
