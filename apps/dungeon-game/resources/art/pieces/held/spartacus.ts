/**
 * The sword of Spartacus in a hand, which takes it where it would take any other of its kind. Its icon shares its
 * colors.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { OUTLINE, PIECE_COLORS } from "../colors";

/**
 * The sword of Spartacus: the curved blade of a Thracian, a red rag around the grip and two links of a broken
 * chain.
 */
export const SPARTACUS = Bitmap.parse(
	[
		"..oo.....",
		".obbo....",
		"..obbo...",
		"...obao..",
		"...obaAo.",
		"...obaAo.",
		"..obaAo..",
		"..obaAo..",
		".oggggGo.",
		"..orRo...",
		"..oRro...",
		"..occo...",
		"..oc.co..",
		"...oocCo.",
	],
	{ palettes: { default: { o: OUTLINE, ...PIECE_COLORS.spartacus } } },
);
