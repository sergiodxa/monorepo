/**
 * The face of the porcupine from the front, for the status and the button to ride.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { COLORS } from "./colors";

/** Its face. */
export const FACE = Bitmap.parse(
	[
		"..q..q.qq.q..q..",
		"..rq.rqrrqr.qr..",
		"q..rrrrrrrrrr..q",
		".qrrrrrrrrrrrrq.",
		"..rroaaaaabbrr..",
		"qrroaaaaabbbborq",
		".rroaaaaabbbborr",
		"qroavxasssaxvbor",
		".roaxxsssssxxbor",
		"qrobsssssssssbor",
		".rrosssnnsssSorr",
		"qrrossnnnnssSorq",
		"..rroosnnsSoorr.",
		".q.rrosssSSorr.q",
		"....q.ooooo.q...",
		"................",
	],
	{ palettes: { default: COLORS } },
);
