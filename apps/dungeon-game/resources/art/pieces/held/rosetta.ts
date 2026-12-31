/**
 * The Rosetta stone in a hand, which takes it where it would take any other of its kind. Its icon shares its
 * colors.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { OUTLINE, PIECE_COLORS } from "../colors";

/** The Rosetta stone: dark granite with a corner gone and three kinds of writing, each in its own band. */
export const ROSETTA = Bitmap.parse(
	[
		"...ooooo.",
		"..onnnno.",
		".onynynno",
		"onnnnnnno",
		"onynyynmo",
		"otmtmmtmo",
		"ommtmtmmo",
		"omcccmcMo",
		"omccmccMo",
		"ommmmmMo.",
		".ooooooo.",
	],
	{ palettes: { default: { o: OUTLINE, ...PIECE_COLORS.rosetta } } },
);
