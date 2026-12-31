/**
 * The statue of a cat in its niche.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../../tileset";
import { PALETTE } from "../palette";

/** The statue of a cat in its niche. */
export const CAT: Bitmap = drawn(
	[
		".0....0.....",
		"0W0..0W0....",
		"0WW00WW0....",
		"0WWWWWU0....",
		"0y0WW0y0....",
		"0WWWWUU0....",
		".0WWUU0.....",
		".0TTTT0.....",
		".0WWWU00....",
		"0WWWWWUU0...",
		"0WWWWWUU0...",
		"0WUWWUUU0...",
		"0WUWWUUU00..",
		"0WUWWUUU0U0.",
		"0WUWWUUU0U0.",
		"0WUWWUUUUU0.",
		"000000000000",
	],
	PALETTE,
);
