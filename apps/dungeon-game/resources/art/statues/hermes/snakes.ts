/**
 * The two snakes around the staff of Hermes.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../tileset";
import { STATUE_COLORS } from "../colors";

/** The two snakes around the staff of Hermes. */
export const SNAKES: Bitmap = drawn(
	[
		"oo.....oo..",
		"obboooobbo.",
		".obbyybbo..",
		"..oozyoo...",
		"..oboobo...",
		".obo..obo..",
		".obo..obo..",
		"..oboobo...",
		"...obbo....",
		"..oboobo...",
		"..obo.obo..",
		"..oboobo...",
		"...ooo.....",
	],
	STATUE_COLORS,
);
