/**
 * The ring in the rock that held a chain.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../../tileset";
import { PALETTE } from "../palette";

/** The ring in the rock that held a chain. */
export const RING: Bitmap = drawn(
	["..0000..", ".0MMMM0.", "0MN00Mn0", "0M0..0n0", "0Mn00nn0", ".0nnnn0.", "..0000.."],
	PALETTE,
);
