/**
 * The Scales of the Hydra: green scales that lie one over another, with the two eyes of a snake watching from among them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { EDGE } from "../../../icon-lines";

/** The colors it has both in a hand and in its icon. */
const COLORS = {
	l: "#90dc58",
	g: "#4cac44",
	G: "#2c7c40",
	K: "#14442c",
	r: "#d8f098",
	R: "#6c9c48",
	y: "#ffe040",
	e: "#ff9828",
	p: "#180c1c",
};

/** The shield as the character holds it, from the front, with the outline of everything held in a hand. */
export const HYDRA_SHIELD = Bitmap.parse(
	[
		".oooooooo.",
		"orrrrrrRRo",
		"orKlKGKlRo",
		"orKKGKKKRo",
		"orypKKpyRo",
		"orKyKKyGRo",
		".orKlgGRo.",
		"..oRlgRo..",
		"...oRRo...",
		"....oo....",
	],
	{ palettes: { default: { ...COLORS, o: "#1d1626" } } },
);

/** The icon of the shield. */
export const HYDRA_SHIELD_ICON = Bitmap.parse(
	[
		"......oooo......",
		".ooooorrrrooooo.",
		"orrrrrKlKGrrrRRo",
		"orlgGKlgGKlgGKRo",
		"orlgGKlgGKlgGKRo",
		"orKKKlKGKlKKKKRo",
		"oryyKKKKlKKKyyRo",
		"oryypyKKlKypyyRo",
		"orKypeKlKKepyKRo",
		".orKKKlgGKKKKRo.",
		".orgGKlgGKlgGRo.",
		"..orKlKGKlKGRo..",
		"...oRgGKlgGRo...",
		"....oRRKlRRo....",
		".....ooRRoo.....",
		".......oo.......",
	],
	{ palettes: { default: { ...COLORS, o: EDGE } } },
);
