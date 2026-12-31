/**
 * The anvil of Hephaestus.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../tileset";
import { STATUE_COLORS } from "../colors";

/** The anvil of Hephaestus. */
export const ANVIL: Bitmap = drawn(
	[
		"oooooooooooo",
		".ozyyyyyyyYo",
		"oooooooooooo",
		"oabbbaaaaDDo",
		".ooDDDDDDoo.",
		"...oDDDo....",
		"...oDDDo....",
		"..oDDDDDo...",
		".oDDDDDDDo..",
		".ooooooooo..",
	],
	STATUE_COLORS,
);
