/**
 * A link of a chain from its front.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../../tileset";
import { PALETTE } from "../palette";

/** A link of a chain from its front. */
export const FRONT_LINK: Bitmap = drawn(
	["0MMMM0", "MN00Mn", "M0..0n", "M0..0n", "Mn00nn", "0nnnn0"],
	PALETTE,
);
