/**
 * The leather apron of Hephaestus.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../tileset";
import { STATUE_COLORS } from "../colors";

/** The leather apron of Hephaestus. */
export const APRON: Bitmap = drawn(
	[
		"..oooooooo..",
		".oDDDDDDDDo.",
		".oDAAAAAADo.",
		".oDAAAAAADo.",
		".oDAAAAAADo.",
		"oyyyyyyyyyYo",
		"oDAADAAADAAo",
		"oDAADAAADAAo",
		"oDAADAAADAAo",
		"oDAADAAADAAo",
		".oDADAAADAo.",
		"..oooooooo..",
	],
	STATUE_COLORS,
);
