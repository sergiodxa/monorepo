/**
 * A pumpkin with its leaves.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../../tileset";
import { TOWN_PALETTE } from "../../palette";

/** A pumpkin with its leaves. */
export const PUMPKIN: Bitmap = drawn(
	[
		"....KK.....",
		".JJ..K..JJ.",
		"JIJ.0000.JJ",
		"..00xvxw00.",
		".0xvxxvxxw0",
		".0xvxxvxxw0",
		".0xxxxxxww0",
		"..0wxxxww0.",
		"...000000..",
	],
	TOWN_PALETTE,
);
