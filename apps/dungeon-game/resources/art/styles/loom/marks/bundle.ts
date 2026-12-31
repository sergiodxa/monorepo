/**
 * Something small, wrapped in silk.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../../tileset";
import { PALETTE } from "../palette";

/** Something small, wrapped in silk. */
export const BUNDLE: Bitmap = drawn(
	[".000..", "0ABC0.", "0CBB0.", "0ABC0.", ".000..", "....BB"],
	PALETTE,
);
