/**
 * The snake around the arm of Loki.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../tileset";
import { STATUE_COLORS } from "../colors";

/** The snake around the arm of Loki. */
export const SNAKE: Bitmap = drawn(
	[
		"......ooo..",
		".oooooAAAo.",
		"oAzAAAAAao.",
		".oooooooAao",
		".....ooAAao",
		"..ooAAAaoo.",
		".oAAaaoo...",
		".oAaooooo..",
		"..oAAAAAAo.",
		"...ooooaAAo",
		".......oooo",
	],
	STATUE_COLORS,
);
