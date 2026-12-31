/**
 * The sign beside the number of the floor, on the status.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

/** Steps going down. */
export const STAIRS = Bitmap.parse(
	[
		"oooo............",
		"owwwo...........",
		"oaaao...........",
		"oaaaoooo........",
		"oaaawwwwo.......",
		"oaaaAAAAo.......",
		"oaaaAAAAoooo....",
		"oaaaAAAAwwwwo...",
		"oaaaAAAAaaaao...",
		"oaaaAAAAaaaaoooo",
		"oaaaAAAAaaaawwwo",
		"oaaaAAAAaaaaAAAo",
		"oaaaAAAAaaaaAAAo",
		"oooooooooooooooo",
	],
	{ palettes: { default: { o: "#1a1624", w: "#f0ecff", a: "#a8a2d0", A: "#8680b0" } } },
);
