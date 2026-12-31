/**
 * The frame around the words of the glow.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { GLOW_COLORS } from "./glow-colors";

/** A round band of light with two sparks loose. */
export const GLOW_FRAME = Bitmap.parse(
	[
		"..............a..",
		"......aaaaa..awa.",
		"....aayyyyyaa.a..",
		"...ayyeeeeeyya...",
		"..ayyennnnneyya..",
		"..ayennnnnnneya..",
		".ayennnnnnnnneya.",
		".ayennnnnnnnneya.",
		".ayennnnnnnnneya.",
		".ayennnnnnnnneya.",
		".ayennnnnnnnneya.",
		"..ayennnnnnneya..",
		"..ayyennnnneyya..",
		"...ayyeeeeeyya...",
		"..a.aayyyyyaa....",
		".awa..aaaaa......",
		"..a..............",
	],
	{ palettes: GLOW_COLORS },
);
