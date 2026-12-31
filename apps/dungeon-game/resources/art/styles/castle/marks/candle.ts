/**
 * A candle and its flame.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../../tileset";
import { PALETTE } from "../palette";

/** A candle and its flame. */
export const CANDLE: Bitmap = drawn(
	[".1.", "121", "121", "232", ".3.", "www", "wwS", "wwS"],
	PALETTE,
);
