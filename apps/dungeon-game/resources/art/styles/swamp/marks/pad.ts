/**
 * The pad of a water lily.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../../tileset";
import { PALETTE } from "../palette";

/** The pad of a water lily. */
export const PAD: Bitmap = drawn(
	["..LLLL..", ".LLLLLM.", "LLLLMNMM", ".MLLMMM.", "..MMMM.."],
	PALETTE,
);
