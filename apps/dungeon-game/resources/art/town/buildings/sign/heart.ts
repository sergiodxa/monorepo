/**
 * The heart on the sign of home.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../../tileset";
import { TOWN_PALETTE } from "../../palette";

/** The heart on the sign of home. */
export const HEART: Bitmap = drawn(
	[
		"............",
		".000....000.",
		"0QQ30..03330",
		"0Q3333333330",
		"0333333333.0",
		".0333333300.",
		"..0333330...",
		"...03330....",
		"....030.....",
		".....0......",
	],
	TOWN_PALETTE,
);
