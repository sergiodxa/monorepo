/**
 * The skin a snake left behind.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../../tileset";
import { PALETTE } from "../palette";

/** The skin a snake left behind. */
export const SKIN_SHED: Bitmap = drawn(
	[".PP....PP.", "PQQP..PQQP", "P..PQQP..P", "....PP...."],
	PALETTE,
);
