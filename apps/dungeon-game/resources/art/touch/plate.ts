/**
 * The plate for the number of what the belt has.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

/** The dark plate a number goes on, over the lower right of a button. */
export const PLATE = Bitmap.parse(
	[
		"..ooooooooo..",
		".okkkkkkkkko.",
		"okkkkkkkkkkko",
		"okkkkkkkkkkko",
		"okkkkkkkkkkko",
		"okkkkkkkkkkko",
		"okkkkkkkkkkko",
		"okkkkkkkkkkko",
		"okkkkkkkkkkko",
		"okkkkkkkkkkko",
		".okkkkkkkkko.",
		"..ooooooooo..",
	],
	{
		palettes: {
			default: {
				o: "#e4e0ff",
				k: "#0a0818",
			},
		},
	},
);
