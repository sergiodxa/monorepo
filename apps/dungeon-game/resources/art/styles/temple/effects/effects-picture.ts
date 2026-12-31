/**
 * The picture on the floor, with holes where stones are missing and eyes that light up now and then. One of
 * the effects of the Temple.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Shape } from "../../../creatures/figure";
import type { Palette } from "../../../sprite";

import { animate } from "../../../spells/effect";

/** The colors of the picture: its frame, its ground, and those of the guard it is of. */
const STONES: Palette = {
	o: "#241820",
	g: "#d8c49c",
	G: "#b89c74",
	y: "#e0a848",
	a: "#6cb8b0",
	b: "#347880",
	r: "#c84c44",
	h: "#1c1420",
	x: "#ffe070",
	w: "#f8f0dc",
};

/** The guard as the floor shows it, one letter for each small stone; an h is one that is missing. */
const PICTURE = [
	"yyyyyyyyyy",
	"yggrrrrggy",
	"ygrgaaghgy",
	"wggbxbxggy",
	"wghaaaaggy",
	"wgaabhargy",
	"yaabaarrry",
	"wgghbagrgy",
	"wggaahaggy",
	"hggbghbggy",
	"yyyyyyhyyy",
] as const;

/** The stones of the picture, three pixels each with the joint between them. */
function picture(isLit: boolean): Shape {
	return (x, y) => {
		let [across, down] = [Math.floor(x + 15), Math.floor(y + 24)];
		let key = PICTURE[Math.floor(down / 3)]?.[Math.floor(across / 3)];
		if (across < 0 || key === undefined) return null;
		if (across % 3 === 2 || down % 3 === 2) return "o";
		if (key === "x" && !isLit) return "b";
		return key === "g" && (across * 5 + down * 3) % 7 < 2 ? "G" : key;
	};
}

/** The picture on the floor, with holes where stones are missing and eyes that light up now and then. */
export const effectsPicture = animate(
	{ width: 34, height: 38, anchor: [17, 28], frames: 8, rate: 3, loops: true },
	STONES,
	(effect, frame) => effect.mark(picture(frame > 5)),
);
