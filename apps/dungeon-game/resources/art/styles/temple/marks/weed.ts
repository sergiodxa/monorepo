/**
 * Weeds that grow from the water.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../../tileset";
import { PALETTE } from "../palette";

/** Weeds that grow from the water. */
export const WEED: Bitmap = drawn(
	["..n...n.", ".nm..nm.", "..mn.m..", "n.m.mn.n", ".mmmmmm."],
	PALETTE,
);
