/**
 * The nail of Talos in a hand, point up, held by the same grip as any other weapon of its kind.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { BRONZE } from "./colors";

/** A spike of bronze with a wide flat head, wet with what ran through him. */
export const NAIL = Bitmap.parse(
	[
		"...o...",
		"..oxo..",
		"..oxo..",
		"..oyo..",
		".obxAo.",
		".obaAo.",
		".obaAo.",
		".obaAo.",
		"..oao..",
		".obaAo.",
		".ooooo.",
	],
	{ palettes: { default: BRONZE } },
);
