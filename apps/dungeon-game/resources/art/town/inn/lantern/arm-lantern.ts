/**
 * A lantern on an iron arm, for a wall.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../../tileset";
import { TOWN_PALETTE } from "../../palette";

/** A lantern on an iron arm, for a wall. */
export const ARM_LANTERN: Bitmap = drawn(
	[
		"..00000000000...",
		".0777777777780..",
		"..0000000007800.",
		".........00780..",
		"........0uvvw0..",
		".......0uvvvvw0.",
		"......0000000000",
		"......0NNO00OP0.",
		"......0NOO0OOP0.",
		"......0NOO0OPP0.",
		"......0NOO0OPP0.",
		"......0NOO0OPP0.",
		"......0OOP0PPP0.",
		"......0000000000",
		".......0vwwwwG0.",
		"........000000..",
	],
	TOWN_PALETTE,
);
