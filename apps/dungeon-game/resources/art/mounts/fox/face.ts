/**
 * The face of the fox from the front, for the status and the button to ride.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { COLORS } from "./colors";

/** Its face. */
export const FACE = Bitmap.parse(
	[
		".o............o.",
		"oao..........oao",
		"oaao........oaao",
		"oaaao......oaaao",
		"oaiaaooooooaaiao",
		"oaiiaaaaaabbiiao",
		"oaiaaaaaaabbbiao",
		"oaaaaaaaabbbbbao",
		"oaavxaaaabbxvbbo",
		"oaaxxaaaabbxxbbo",
		"oawwwaaabbbwwwbo",
		".owwwwabbbwwwwo.",
		"..owwwwxxwwwWo..",
		"...owwwxxwwWo...",
		"....oowwwWoo....",
		"......oooo......",
	],
	{ palettes: { default: COLORS } },
);
