/**
 * Weeds that grew where the water was.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../tileset";

import { PALETTE } from "./palette";

/** Weeds that grew where the water was. */
export const WEED: Bitmap = drawn(
	[
		"..n......n..",
		".nm..n...mn.",
		"..mn.m..nm..",
		"n..m.mn.m..n",
		"mn.mmm.mm.nm",
		".mMmMmmMmMm.",
		"..MMmMMmMM..",
	],
	PALETTE,
);
