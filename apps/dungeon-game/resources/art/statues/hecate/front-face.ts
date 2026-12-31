/**
 * The face of Hecate that looks ahead.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../tileset";
import { STATUE_COLORS } from "../colors";

/** The face of Hecate that looks ahead. */
export const FRONT_FACE: Bitmap = drawn(
	[
		"..ooooo..",
		".obccbao.",
		"obccbbbAo",
		"oboobooAo",
		"obbbcbbAo",
		"obbbcbbAo",
		".obDDDAo.",
		"..obbAo..",
		"...ooo...",
	],
	STATUE_COLORS,
);
