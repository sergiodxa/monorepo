/**
 * A tuft of weed.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../../tileset";
import { PALETTE } from "../palette";

/** A tuft of weed. */
export const TUFT: Bitmap = drawn(
	["..n..n..", ".n0nn0n.", "..mn.m..", "n.mm.mn.", ".mmmmmm."],
	PALETTE,
);
