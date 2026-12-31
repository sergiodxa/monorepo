/**
 * A bed under a moon, for the great sign of the inn.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../../tileset";
import { TOWN_PALETTE } from "../../palette";

/** A bed under a moon, for the great sign of the inn. */
export const BED: Bitmap = drawn(
	[
		"......................uuu.........",
		".....................uuu..........",
		".u..................uuu.......u...",
		"....................uuu...........",
		".00.................uuuu....u.....",
		".0F0.........u.......uuuuu........",
		".0F0...................uuu......00",
		".0F00000000....................0F0",
		".0F0RRRRRR0000000000000000000000F0",
		".0F0RRRRVV0222222222222222222220F0",
		".0F000000000223333333333333333330F",
		".0FEEEEEEEEEEEEEEEEEEEEEEEEEEEEEF0",
		".0FGGGGGGGGGGGGGGGGGGGGGGGGGGGGGF0",
		".0F000000000000000000000000000000F",
		".0F0...........................0F0",
		".000...........................000",
	],
	TOWN_PALETTE,
);
