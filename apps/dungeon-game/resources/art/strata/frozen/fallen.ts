/**
 * Somebody who fell long ago, dark behind the ice with a sword in both hands.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../tileset";

import { PALETTE } from "./palette";

/** Somebody who fell long ago, dark behind the ice with a sword in both hands. */
export const FALLEN: Bitmap = drawn(
	[
		".....qqqq.....",
		"....qqqqqq....",
		"....qppppq....",
		"....qp0p0p....",
		"....qppppq....",
		".....qppq.....",
		"...qqqqqqqq...",
		"..qqqqqqqqqq..",
		"..qqqpqqpqqq..",
		"..qqqqqqqqqq..",
		"..qq.qqqq.qq..",
		"..pp.qqqq.pp..",
		"...pppTTppp...",
		".....qTTq.....",
		".....qTTq.....",
		".....qTTq.....",
		".....qTTq.....",
		".....qTTq.....",
		".....q.Tq.....",
	],
	PALETTE,
);
