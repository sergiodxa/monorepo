/**
 * The Buckler of Panacea, in a hand and as an icon: a small white buckler with a green rim and
 * a healing herb that sprouts over its edge.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { EDGE } from "../../../icon-lines";

/** The colors of the shield, with the outline it has in a hand. */
const COLORS = {
	o: "#14281e",
	w: "#ffffff",
	s: "#c8dcd0",
	l: "#b0f070",
	g: "#58c050",
	G: "#2c8048",
};

/** The Buckler of Panacea as the character holds it, from the front. */
export const PANACEA_SHIELD = Bitmap.parse(
	[
		"....oo....",
		"...olgo...",
		"..oogGoo..",
		".owwgwwso.",
		".owwglgso.",
		".olggwwso.",
		".owwgwwso.",
		"..oGGGGo..",
		"...oooo...",
		"..........",
	],
	{ palettes: { default: COLORS } },
);

/** The icon of the Buckler of Panacea: a small buckler with a healing herb. */
export const PANACEA_SHIELD_ICON = Bitmap.parse(
	[
		".......oo.......",
		"......olgo......",
		".....olggGo.....",
		"...ooolgGGooo...",
		"..oggwlgGGwgGo..",
		".ogwwwwgGwwwsGo.",
		".ogwwwwgwllwsGo.",
		".ogwwwwgggGwsGo.",
		".ogwllwgGwwwsGo.",
		".ogwgggGwwwwsGo.",
		".ogwwgGGwllwsGo.",
		".ogwwwwgggGwsGo.",
		"..ogwwwgGwwsGo..",
		"...oGssgGssGo...",
		"....oGGGGGGo....",
		".....oooooo.....",
	],
	{ palettes: { default: { ...COLORS, o: EDGE } } },
);
