/**
 * A raven of Odin that looks to the left.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../tileset";
import { STATUE_COLORS } from "../colors";

/** A raven of Odin that looks to the left. */
export const RAVEN: Bitmap = drawn(
	[
		"...oooo..",
		".ooAAAAo.",
		"oDDAzAAo.",
		".oooAAAo.",
		"...oAAAAo",
		"...oAaAAo",
		"....oAaAo",
		".....oAAo",
		"......oAo",
		".......o.",
	],
	STATUE_COLORS,
);
