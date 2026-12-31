/**
 * A rose, lit from the upper left.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../../tileset";
import { PALETTE } from "../palette";

/** A rose, lit from the upper left. */
export const ROSE: Bitmap = drawn(
	["..0000..", ".0PPQQ0.", "0PPQRQQ0", "0PQRRPQ0", "0QQPPQR0", ".0QQQR0.", "..0000.."],
	PALETTE,
);
