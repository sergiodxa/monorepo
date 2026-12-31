/**
 * A bust of bronze in its niche.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../../tileset";
import { PALETTE } from "../palette";

/** A bust of bronze in its niche. */
export const BUST: Bitmap = drawn(
	[
		".0..0.....",
		"0L00L0....",
		"0LLLM00...",
		"0L0LMMM0..",
		".0LLMMM0..",
		"..0LMM0...",
		"..0LMN0...",
		".0LLMMN0..",
		".0LMMMN00.",
		".0LMMMNN0.",
		".0LM0MNN0.",
		".0LM0MMNN0",
		"0LLM0LMMN0",
		"0000000000",
	],
	PALETTE,
);
