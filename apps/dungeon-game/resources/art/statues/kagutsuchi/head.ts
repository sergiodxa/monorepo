/**
 * The head of Kagutsuchi, whose hair is fire.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../tileset";
import { STATUE_COLORS } from "../colors";

/** The head of Kagutsuchi, whose hair is fire. */
export const HEAD: Bitmap = drawn(
	[
		"f.rf.fr.f",
		"rfrffrfrr",
		"bbrbbrbaa",
		"bccbbbbaA",
		"coobbooaA",
		"bbbcbbaaA",
		".bbDDDaA.",
		"..bbaaA..",
	],
	STATUE_COLORS,
);
