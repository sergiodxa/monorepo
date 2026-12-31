/**
 * A bone.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../../tileset";
import { PALETTE } from "../palette";

/** A bone. */
export const BONE: Bitmap = drawn(
	["00....00", "0W0000U0", ".0WWUU0.", "0U0000V0", "00....00"],
	PALETTE,
);
