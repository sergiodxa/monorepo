/**
 * The mushroom that grows in the hollow of the wall.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../../tileset";
import { PALETTE } from "../palette";

/** The mushroom that grows in the hollow of the wall. */
export const HOLLOW_CAP: Bitmap = drawn(
	[".222..", "22112.", "33333.", "..1...", "..1.2.", "..1222", "..1.1.", "..1.1."],
	PALETTE,
);
