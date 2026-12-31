/**
 * The disc of the Discobolus in a hand, which takes it where it would take any other of its kind. Its icon shares
 * its colors.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { OUTLINE, PIECE_COLORS } from "../colors";

/** The disc of the thrower: whole bronze, with rings and a star cut in its middle. */
export const DISCOBOLUS = Bitmap.parse(
	[
		"...ooooo...",
		"..obbbaao..",
		".obbbaaaao.",
		"obbaggaaaAo",
		"obbgaaGaaAo",
		"obagaGGgaAo",
		"oaaaGGgaaAo",
		"oaaaaggaAAo",
		".oaaaaaAAo.",
		"..oaAAAAo..",
		"...ooooo...",
	],
	{ palettes: { default: { o: OUTLINE, ...PIECE_COLORS.discobolus } } },
);
