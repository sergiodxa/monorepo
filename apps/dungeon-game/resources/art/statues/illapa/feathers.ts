/**
 * The feathers of the headdress of Illapa.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../tileset";
import { STATUE_COLORS } from "../colors";

/** The feathers of the headdress of Illapa. */
export const FEATHERS: Bitmap = drawn(
	[
		"...o..oo..o...",
		"..obooccooao..",
		".oobobccbobAo.",
		".obbobcbboaAo.",
		"oobbobcbboaAoo",
		"obobobcbboaoAo",
		"obbooyyyyooaAo",
		".oyyyzLLzyyyo.",
		".oYyyzLLzyyYo.",
		"..oooyyyyooo..",
	],
	STATUE_COLORS,
);
