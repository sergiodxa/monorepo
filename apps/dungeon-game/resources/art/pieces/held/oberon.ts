/**
 * The horn of Oberon in a hand, which takes it where it would take any other of its kind. Its icon shares its
 * colors.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { OUTLINE, PIECE_COLORS } from "../colors";

/** The horn of Oberon: white, with rings of silver and a sprig in flower tied to it. */
export const OBERON = Bitmap.parse(
	[
		".oooo.....",
		"osSsSo....",
		"owwddo....",
		"owwdog.oo.",
		"owwogfgoso",
		".owwgvgdso",
		".owwwggddo",
		"..owsSddo.",
		"...ooooo..",
	],
	{ palettes: { default: { o: OUTLINE, ...PIECE_COLORS.oberon } } },
);
