/**
 * The head of Ogun, with his cap and his beard.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../tileset";
import { STATUE_COLORS } from "../colors";

/** The head of Ogun, with his cap and his beard. */
export const HEAD: Bitmap = drawn(
	[
		"...oooooo...",
		"..obcbbaAo..",
		".obccbbaaAo.",
		".obcbbbaaAo.",
		".oyzzyyyyYo.",
		".ooooooooooo",
		"oDbccbbbaaDo",
		"oDcoobbooaDo",
		".obbbcbbaao.",
		".oDbDDDDaDo.",
		"..oDDaADDo..",
		"...ooDDoo...",
	],
	STATUE_COLORS,
);
