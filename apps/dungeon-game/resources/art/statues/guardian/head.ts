/**
 * The head of the guardian, with hair that falls in waves on both sides of a face at rest.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../tileset";
import { STATUE_COLORS } from "../colors";

/** The head of the guardian, with hair that falls in waves on both sides of a face at rest. */
export const HEAD: Bitmap = drawn(
	[
		".....oooooo.....",
		"...oobbbaaaoo...",
		"..obccbDbbaaAo..",
		".oabccbDbbbaaAo.",
		".obccbaoDbbbaAo.",
		"oabcbDobboDbaaAo",
		"oabbDbccbbbDbaAo",
		"oaaDbcccbbbaDaAo",
		"obaobbbbbbbaoaAo",
		"oabaooobbooaoaAo",
		"oaaobbbbbbbaoAAo",
		".oabcbbbbbbaoAo.",
		"oabaobbDDbaoaAAo",
		"oaacaobbbaooAaAo",
		"oabaoooooooaaAAo",
		".oaaao....oaAAo.",
		"..oao......oAo..",
		"...o........o...",
	],
	STATUE_COLORS,
);
