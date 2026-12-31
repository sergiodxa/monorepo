/**
 * A figure of the paper on the walls, half a tile wide.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../../tileset";
import { PALETTE } from "../palette";

/** A figure of the paper on the walls, half a tile wide. */
export const FIGURE: Bitmap = drawn(
	[
		".......CC.......",
		"......CBBC......",
		"...C..CBBC..C...",
		"..CBC.CBBC.CBC..",
		"..CBBCCBBCCBBC..",
		"...CBBBBBBBBC...",
		"....CCBBBBCC....",
		"..CC..CBBC..CC..",
		".CBBC.CBBC.CBBC.",
		".CBC..CBBC..CBC.",
		"..C....CC....C..",
		".......CC.......",
	],
	PALETTE,
);
