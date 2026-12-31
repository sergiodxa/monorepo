/**
 * The bottle on the sign of the shop.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../../tileset";
import { TOWN_PALETTE } from "../../palette";

/** The bottle on the sign of the shop. */
export const BOTTLE: Bitmap = drawn(
	[
		"....0000....",
		"....0ww0....",
		"....0NN0....",
		"...0N..N0...",
		"..0N3333N0..",
		".0N233333N0.",
		".0N223333N0.",
		".0N333333N0.",
		"..0N3333N0..",
		"...000000...",
	],
	TOWN_PALETTE,
);
