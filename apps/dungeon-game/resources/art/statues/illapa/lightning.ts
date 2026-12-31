/**
 * The lightning in the hand of Illapa.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../tileset";
import { STATUE_COLORS } from "../colors";

/** The lightning in the hand of Illapa. */
export const LIGHTNING: Bitmap = drawn(
	[
		"....ooo",
		"...olLo",
		"..olLo.",
		".olLo..",
		"olllooo",
		"ooollLo",
		"..olLo.",
		".olLo..",
		"olLo...",
		"oLo....",
		"oo.....",
	],
	STATUE_COLORS,
);
