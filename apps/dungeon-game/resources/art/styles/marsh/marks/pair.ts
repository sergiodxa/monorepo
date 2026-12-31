/**
 * Two young mushrooms.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../../tileset";
import { PALETTE } from "../palette";

/** Two young mushrooms. */
export const PAIR: Bitmap = drawn(
	["...00..", ".00GH0.", "0GH0I0.", "0HI0V..", ".TV.0..", ".00...."],
	PALETTE,
);
