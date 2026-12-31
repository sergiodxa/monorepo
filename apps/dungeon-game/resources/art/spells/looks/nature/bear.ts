/**
 * The icon of the spell named bear, for its slot and the menus.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { COATS } from "./colors";

/** The coats of the branch with the colors of this animal. */
const PALETTES = { default: { ...COATS, a: "#a8743c", b: "#7c4c2c", c: "#503024", f: "#e8c890" } };

/** The icon of the spell named bear. */
export const BEAR = Bitmap.parse(
	[
		"..ooo......ooo..",
		".occco....occco.",
		".ocacooooooacco.",
		".occaaaaaaaacco.",
		"..oaaabbbbaaao..",
		".oaaabbbbbbaaao.",
		".oaekaabbaakeao.",
		".obaaaffffaaabo.",
		".obbaffkkffabbo.",
		"..obbffkkffbbo..",
		".ojobffffffbojo.",
		"ojJjobfkkfbojJjo",
		".oojJjooooJjJoo.",
		"...ojJjyyjJjo...",
		"....oojjjjoo....",
		"......oooo......",
	],
	{ palettes: PALETTES },
);
