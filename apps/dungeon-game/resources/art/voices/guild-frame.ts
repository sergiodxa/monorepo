/**
 * The frame around the words of the Guild.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { GUILD_COLORS } from "./guild-colors";

/** A steel plate with its corners cut inwards, and the shield of the Guild. */
export const GUILD_FRAME = Bitmap.parse(
	[
		".................",
		".....kkkkkkk.....",
		".....klllllk.....",
		".....klmmmmk.....",
		".kkkkklkkkmkkkkk.",
		".kllllmknkmllmbk.",
		".klmkkkknkkkkmbk.",
		".klmknnnnnnnkmbk.",
		".klmknnnnnnnkmbk.",
		".klmknnnnnnnkmbk.",
		".klmkkkknkkkkmbk.",
		".klmmmmknkmmmmbk.",
		".kkkkkmkkkmkkkkk.",
		".....kmmmmbk.....",
		".....kbbbbbk.....",
		".....kkkkkkk.....",
		".................",
	],
	{ palettes: GUILD_COLORS },
);
