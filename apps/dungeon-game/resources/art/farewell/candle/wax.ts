/**
 * The wax of the candle, in its small dish.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../tileset";

import { CANDLE_COLORS } from "./colors";

/** The wax of the candle, in its small dish. */
export const WAX: Bitmap = drawn(
	[
		"....oo....",
		"...owwo...",
		"...owvo...",
		"...owvo...",
		"...owvo...",
		"...owvo...",
		"..oowvoo..",
		".ogowvogo.",
		"oggggggggo",
		".oGGGGGGo.",
		"..oooooo..",
	],
	CANDLE_COLORS,
);
