/**
 * The weapon of Tiamat as a long sword in a hand. It has a shape of its own, and the outline of what is made of
 * orichalcum.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { METAL_COLORS } from "../../weapons/palettes";

import { FANG_COLORS } from "./colors";

/** A fang that bends to one side and back. */
export const FANG_LONG_SWORD = Bitmap.parse(
	[
		"...o...",
		"..obo..",
		"..obo..",
		".obaAo.",
		".obaAo.",
		"..obaAo",
		"..obaAo",
		"..obaAo",
		".obaAo.",
		".obaAo.",
		"gooaoog",
		"oggrGGo",
		".ookoo.",
		"..oKo..",
		"..oko..",
		"...g...",
	],
	{ palettes: { default: { ...METAL_COLORS.orichalcum, ...FANG_COLORS } } },
);
