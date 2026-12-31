/**
 * A flame that burns blue over its candle, by its foot.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../../tileset";
import { PALETTE } from "../palette";

/** A flame that burns blue over its candle, by its foot. */
export const CANDLE: Bitmap = drawn(
	["..1..", ".121.", ".121.", ".232.", "..3..", ".www.", ".wSS.", ".wSS.", ".wSS."],
	PALETTE,
);
