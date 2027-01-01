/**
 * The Mirror of Perseus, a disc of silver polished until it reflects: three snakes look
 * out over its rim, and a band of light crosses the glass.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { EDGE } from "../../../icon-lines";

/** The colors of the shield, the same in a hand and in its icon. */
const COLORS = {
	o: "#1a2034",
	b: "#dce8f4",
	w: "#ffffff",
	a: "#a8bcd4",
	c: "#6c80a0",
	g: "#58c070",
	G: "#2c7c50",
	y: "#ffe058",
	r: "#f06078",
};

/** The Mirror of Perseus, with its three snakes. */
export const MIRROR_SHIELD = Bitmap.parse(
	[
		".o...o..o.",
		"ogooogoogo",
		".oGbbwwGo.",
		".obbwwabo.",
		"obbwwabaao",
		"obwwabaaco",
		"owwabaacco",
		".oabaacco.",
		"..oaacco..",
		"...oooo...",
	],
	{ palettes: { default: COLORS } },
);

/** The Mirror of Perseus, with the eyes and the tongues of its snakes. */
export const MIRROR_SHIELD_ICON = Bitmap.parse(
	[
		".......oo.......",
		"..oo..ogyo..oo..",
		".oygo.oGgroogyo.",
		"orggoobbbbooggro",
		".ooGbbaawwbcGoo.",
		"..obaaawwaawco..",
		"..obaawwaawaco..",
		".obaawwaawaaaco.",
		".obawwaawaaacco.",
		".obwwaawaaaccco.",
		".obwaawaaacccco.",
		"..obawaaacccco..",
		"..ocwaaaccccco..",
		"...occaccccco...",
		"....ooccccoo....",
		"......oooo......",
	],
	{ palettes: { default: { ...COLORS, o: EDGE } } },
);
