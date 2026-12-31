/**
 * The face of Hecate that looks to the right.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../tileset";
import { STATUE_COLORS } from "../colors";

/** The face of Hecate that looks to the right. */
export const RIGHT_FACE: Bitmap = drawn(
	[
		"ooo....",
		"aaaao..",
		"abbbao.",
		"AbooAo.",
		"AbbbbAo",
		"AbbbAoo",
		".ADDAo.",
		".AAAAo.",
		".oooo..",
	],
	STATUE_COLORS,
);
