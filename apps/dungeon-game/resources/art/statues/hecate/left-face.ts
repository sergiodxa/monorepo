/**
 * The face of Hecate that looks to the left.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../tileset";
import { STATUE_COLORS } from "../colors";

/** The face of Hecate that looks to the left. */
export const LEFT_FACE: Bitmap = drawn(
	[
		"...ooo.",
		"..obbbb",
		".obccbb",
		".oboobb",
		"obbbbbb",
		"oobbbbb",
		".oDDbb.",
		".obbba.",
		"..oooo.",
	],
	STATUE_COLORS,
);
