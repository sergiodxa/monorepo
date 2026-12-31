/**
 * A fish somebody brought to the feast.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../../tileset";
import { TOWN_PALETTE } from "../../palette";

/** A fish somebody brought to the feast. */
export const FISH: Bitmap = drawn(
	[
		"........000.......",
		"...00000qqq000.0..",
		"..0qrrrrrrrrrr00s0",
		".0q0rrpprrpprrsss0",
		"..0prrrrrrrrrr00s0",
		"...0000000000..0..",
		".0RRRRRRRRRRRRRV0.",
		"..000000000000000.",
	],
	TOWN_PALETTE,
);
