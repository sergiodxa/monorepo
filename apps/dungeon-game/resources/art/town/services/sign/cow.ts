/**
 * The head on the sign of the ranch.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../../tileset";
import { TOWN_PALETTE } from "../../palette";

/** The head on the sign of the ranch. */
export const COW: Bitmap = drawn(
	[
		".00....00.",
		"0FF0..0FF0",
		"0FF0000FF0",
		".00FFFF00.",
		".0FFFFFF0.",
		".0FFFFFF0.",
		"..0FFFF0..",
		"...0000...",
	],
	TOWN_PALETTE,
);
