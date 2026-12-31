/**
 * A skull before the hole where something slept.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../../tileset";
import { PALETTE } from "../palette";

/** A skull before the hole where something slept. */
export const SKULL: Bitmap = drawn(
	[
		"..0000000...",
		".0qqqqqqq0..",
		"0qqqqqqqqq0.",
		"0q00qq00qp0.",
		"0q00qq00qpp0",
		".0qqq0qqqp0.",
		"..0q0q0q0p0.",
		"...0000000..",
	],
	PALETTE,
);
