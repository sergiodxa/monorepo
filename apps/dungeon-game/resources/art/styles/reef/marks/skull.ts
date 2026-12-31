/**
 * A skull.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../../tileset";
import { PALETTE } from "../palette";

/** A skull. */
export const SKULL: Bitmap = drawn(
	[".00000.", "0WWWWU0", "0W0W0U0", "0WWWUV0", ".0U0V0.", "..000.."],
	PALETTE,
);
