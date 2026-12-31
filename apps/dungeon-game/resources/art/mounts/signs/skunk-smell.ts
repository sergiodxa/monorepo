/**
 * A puff of the smell of a skunk, which its cloud is made of.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

/** The puff. */
export const SMELL = Bitmap.parse(
	[
		"...aabb...",
		"..aaabbb..",
		".aaabbbbc.",
		"aaabbbbbcc",
		"aabbbbbccc",
		".bbbbbccc.",
		"..bbcccc..",
		"....cc....",
	],
	{
		palettes: { default: { light: "#dcf8a0", green: "#a8d850", shade: "#6ca034" } },
		keys: { a: "light", b: "green", c: "shade" },
	},
);
