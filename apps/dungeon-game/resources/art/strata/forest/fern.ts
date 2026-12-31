/**
 * A fern.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../tileset";

import { PALETTE } from "./palette";

/** A fern. */
export const FERN: Bitmap = drawn(
	[
		"..n....n..",
		"n.m.nn.m.n",
		".mm.mm.mm.",
		"n.mmmmmm.n",
		".mmMmmMmm.",
		"..MMmmMM..",
		"...dMMd...",
	],
	PALETTE,
);
