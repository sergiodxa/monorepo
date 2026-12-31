/**
 * The map on the front of the travel stall.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../../tileset";
import { TOWN_PALETTE } from "../../palette";

/** The map on the front of the travel stall. */
export const MAP: Bitmap = drawn(
	[
		"000000000000000000000000",
		"0ABBBBBBBBBBBBBBBBBBBBC0",
		"0BBbbbBBBBBFFBBBBByByBC0",
		"0BbbccbBBFFBBFFBBBByBBC0",
		"0BBbcbBBFBBBBBBFFByByBC0",
		"0BBBBBFFBBBqqqBBBFBBBBC0",
		"0BBBBBBBBqqqrqqBBBBBBBC0",
		"0CCCCCCCCCCCCCCCCCCCCCC0",
		"000000000000000000000000",
	],
	TOWN_PALETTE,
);
