/**
 * The face of the hare from the front, for the status and the button to ride.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { COLORS } from "./colors";

/** Its face. */
export const FACE = Bitmap.parse(
	[
		".ooo........ooo.",
		"oadao......oadbo",
		"oaiao......oaibo",
		"oaiao......oaibo",
		".oaiao....oaibo.",
		".oaiaoooooobibo.",
		"..oaaaaaaabbbo..",
		".oaaaaaaabbbbbo.",
		".oaxxaaaabbxxbo.",
		".oaxwaaaabbwxbo.",
		".oaxxaaabbbxxbo.",
		".oaaaawnnwbbbbo.",
		"..obawwnnwwbco..",
		"...obwwwwwwco...",
		"....oowwwwoo....",
		"......oooo......",
	],
	{ palettes: { default: COLORS } },
);
