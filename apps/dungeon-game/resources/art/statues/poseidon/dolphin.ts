/**
 * A dolphin that leaps out of the water, up and to the left.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../tileset";
import { STATUE_COLORS } from "../colors";

/** A dolphin that leaps out of the water, up and to the left. */
export const DOLPHIN: Bitmap = drawn(
	[
		"...oooo........",
		"..obaaaoo.oo...",
		".obaaaaAAoDo...",
		"oaaoaaaaAADo...",
		"occccaaaAAADo..",
		".ooooccaaAADo..",
		".....occaaAADo.",
		"....oAoccaAADo.",
		"....oDo.ocaADo.",
		".....oo.ocaADo.",
		".........ocADo.",
		".........ocADo.",
	],
	STATUE_COLORS,
);
