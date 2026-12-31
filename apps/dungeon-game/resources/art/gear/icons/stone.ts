/**
 * The icon of the stone that takes the character home.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { EDGE } from "../../icon-lines";

/** The return stone: smooth and violet, with a rune of light that points home. */
export const STONE_ICON = Bitmap.parse(
	[
		"................",
		".....oooooo.....",
		"...oobbbbaaoo...",
		"..obbbbaaaaaao..",
		".obbbbawwaaaaAo.",
		".obbbawwwwaaaAo.",
		"obbbawwaawwaaAAo",
		"obbawwaaaawwaAAo",
		"obaaaaawwaaaaAAo",
		"oaaaaawwwwaaAAAo",
		"oaaaawwaawwaAAAo",
		".oaawwaaaawwAAo.",
		".oaaaaaaaaaAAAo.",
		"..oaAAAAAAAAAo..",
		"...oooooooooo...",
		"................",
	],
	{ palettes: { default: { o: EDGE, b: "#b898f0", a: "#7c58c8", A: "#4c3490", w: "#c8fff0" } } },
);
