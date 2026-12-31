/**
 * The round cap of Hephaestus.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../tileset";
import { STATUE_COLORS } from "../colors";

/** The round cap of Hephaestus. */
export const CAP: Bitmap = drawn(
	[
		"....ooo....",
		"...obbao...",
		"..obcbaao..",
		".obccbaaDo.",
		".obcbbaaDo.",
		"oyyyyyyyyYo",
		"ooooooooooo",
	],
	STATUE_COLORS,
);
