/**
 * The crow that lands on the hand of Morrigan.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../tileset";
import { STATUE_COLORS } from "../colors";

/** The crow that lands on the hand of Morrigan. */
export const CROW: Bitmap = drawn(
	[
		"o..........",
		"oDoo.....oo",
		"oADDo..ooDo",
		".oADDooDDo.",
		"..oADooADo.",
		"...oooADDo.",
		"..oDDoADo..",
		"yyDzDDDDo..",
		"..oDDADDDo.",
		"...oDADDDDo",
		"....oooDDo.",
		".....y.yo..",
	],
	STATUE_COLORS,
);
