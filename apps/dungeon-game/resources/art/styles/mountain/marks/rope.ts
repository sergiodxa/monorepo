/**
 * The rope around a post of red lacquer.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../../tileset";
import { PALETTE } from "../palette";

/** The rope around a post of red lacquer. */
export const ROPE: Bitmap = drawn(
	["ww..", "0ww.", ".0ww", ".ww0", "ww0.", "0ww.", ".00."],
	PALETTE,
);
