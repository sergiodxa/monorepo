/**
 * The trident of Triton in a hand, which takes it where it would take any other of its kind. Its icon shares its
 * colors.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { OUTLINE, PIECE_COLORS } from "../colors";

/** The trident of Triton: three prongs of coral that grow from a shell, on a shaft with a braid of seaweed. */
export const TRITON = Bitmap.parse(
	[
		"....o....",
		".o.oco.o.",
		"ocoocooco",
		"ocCococCo",
		"oCo.cCoCo",
		"ocoocCoco",
		"ocCocCcCo",
		".oCccCCo.",
		".owwpwwo.",
		"owpwpwpPo",
		".owpwpPo.",
		"..owpPo..",
		"...otTo..",
		"...ogTo..",
		"...ottGo.",
		"...otTo..",
		"...otTo..",
		"...ogTo..",
		"...ottGo.",
		"...otTo..",
		"...otTo..",
		"...ogTo..",
		"...ottGo.",
		"...otTo..",
		"...otTo..",
		"...owPo..",
		"....oo...",
	],
	{ palettes: { default: { o: OUTLINE, ...PIECE_COLORS.triton } } },
);
