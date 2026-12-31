/**
 * The iron mask in a hand, which takes it where it would take any other of its kind. Its icon shares its colors.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { OUTLINE, PIECE_COLORS } from "../colors";

/** The iron mask: a face of plates and rivets, shut by a bar over its mouth. */
export const IRON_MASK = Bitmap.parse(
	[
		"..ooooo..",
		".obbaaao.",
		"obaaaaaAo",
		"obrararao",
		"oboooaooo",
		"oboroaroo",
		"oaaabaaAo",
		"oaoaAaoAo",
		"orgggggro",
		"oaoaoaoAo",
		".oaaaaAo.",
		"..ooooo..",
	],
	{ palettes: { default: { o: OUTLINE, ...PIECE_COLORS.ironmask } } },
);
