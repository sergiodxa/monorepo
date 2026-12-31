/**
 * A plate to hang in the town, whose `1`, `2` and `3` take the hues of each one of its set.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../tileset";
import { TOWN_PALETTE } from "../palette";

/** A plate to hang in the town, whose `1`, `2` and `3` take the hues of each one of its set. */
export const PLATE: Bitmap = drawn(
	[
		".....00000000.....",
		"...001111111200...",
		"..01122222222230..",
		".0112RRRRRRRR2230.",
		".012RRRRRRRRRR230.",
		"012RRRR1221RRRR230",
		"012RRR122221RRR230",
		"012RRR222222RRR230",
		"012RRR222222RRV230",
		"012RRRR2222RRRV230",
		"012RRRRR33RRRRV230",
		".012RRRR33RRRV230.",
		".0122RRRRRRVV2230.",
		"..01222222222330..",
		"...003333333300...",
		".....00000000.....",
	],
	TOWN_PALETTE,
);
