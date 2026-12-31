/**
 * The first of the runes in the rock.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../../tileset";
import { PALETTE } from "../palette";

/** The first of the runes in the rock. */
export const LOW_RUNE: Bitmap = drawn(
	["11....", "1111..", "11.11.", "11..11", "1111..", "11.11.", "11..11", "11....", "11...."],
	PALETTE,
);
