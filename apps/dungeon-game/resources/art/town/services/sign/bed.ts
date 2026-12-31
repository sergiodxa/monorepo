/**
 * The bed on the sign of the inn.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../../tileset";
import { TOWN_PALETTE } from "../../palette";

/** The bed on the sign of the inn. */
export const BED: Bitmap = drawn(
	[
		"..........",
		".0......0.",
		".0.000..0.",
		".00RRR000.",
		".0yyyyyy0.",
		".0yyyyyy0.",
		".00000000.",
		".0......0.",
	],
	TOWN_PALETTE,
);
