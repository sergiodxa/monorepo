/**
 * The head of Pollux, with short curls.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../tileset";
import { STATUE_COLORS } from "../colors";

/** The head of Pollux, with short curls. */
export const HEAD: Bitmap = drawn(
	[
		"..oooooo..",
		".obabaaAo.",
		"obacbabaAo",
		"oabbabaaDo",
		"obccbbbaao",
		"ocoobbooao",
		"obbbcbbaAo",
		".obbDDaAo.",
		"..obaaAo..",
		"...oooo...",
	],
	STATUE_COLORS,
);
