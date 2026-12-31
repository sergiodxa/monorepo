/**
 * The wave the dolphin of Poseidon leaps from.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../tileset";
import { STATUE_COLORS } from "../colors";

/** The wave the dolphin of Poseidon leaps from. */
export const WAVE: Bitmap = drawn(
	[
		"....ooo.......oo..",
		"...occco....oocco.",
		"..occiioo.ooccico.",
		".ocio.oicocciiiio.",
		".ociiiiiiiiiiIIIIo",
		"ociIIIIIiiIIIIIIIo",
	],
	STATUE_COLORS,
);
