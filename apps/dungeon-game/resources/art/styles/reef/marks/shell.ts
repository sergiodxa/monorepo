/**
 * A shell.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../../tileset";
import { PALETTE } from "../palette";

/** A shell. */
export const SHELL: Bitmap = drawn(
	["..000..", ".0WWU0.", "0W0WU00", "00..0U0", "....00."],
	PALETTE,
);
