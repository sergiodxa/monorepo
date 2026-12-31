/**
 * The head of Hades, with his crown and his beard.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../tileset";
import { STATUE_COLORS } from "../colors";

/** The head of Hades, with his crown and his beard. */
export const HEAD: Bitmap = drawn(
	[
		"..o..oo..o..",
		".oyooyyooyo.",
		".oyyoyyoyyo.",
		".oyyyzzyyyo.",
		".oyyyyyyyYo.",
		"oDoooooooDDo",
		"oAbccbbbaaDo",
		"oAcoobbooaDo",
		"oAbbbcbbaADo",
		"oADbDDDDaDDo",
		".oDabaaaADo.",
		".oDDaAaADDo.",
		"..oDaAaADo..",
		"...oDADDo...",
		"....oooo....",
	],
	STATUE_COLORS,
);
