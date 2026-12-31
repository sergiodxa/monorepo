/**
 * A starfish.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../../tileset";
import { PALETTE } from "../palette";

/** A starfish. */
export const STAR: Bitmap = drawn(
	["...0...", "..0p0..", "00ppq00", ".0pqq0.", ".0q0q0.", ".00.00."],
	PALETTE,
);
