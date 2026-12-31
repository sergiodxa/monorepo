/**
 * The quill in the ink of a desk.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../../tileset";
import { TOWN_PALETTE } from "../../../town/palette";

/** The quill in the ink of a desk. */
export const QUILL: Bitmap = drawn(
	[".....gg", "....gg.", "...gU..", "..gU...", "..U....", ".W.....", ".W....."],
	TOWN_PALETTE,
);
