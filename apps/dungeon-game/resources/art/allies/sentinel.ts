/**
 * The guardian of runes: a standing stone with a carved face, whose eyes and signs shine blue.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Grid, Palette } from "../sprite";

import { flip } from "../sprite";

import type { AllyLook } from "./look";

/** Carved stone, and the light in its cuts. */
const STONE: Palette = {
	o: "#141828",
	a: "#ccd4e4",
	b: "#98a2bc",
	c: "#68728e",
	d: "#444c68",
	r: "#7c9cff",
	w: "#e8f0ff",
};

/** From the front: brow, eyes, nose and mouth over the sign of its chest. */
const FRONT: Grid = [
	".....oooooo.....",
	"....oaaaabbo....",
	"...oaabbbbbco...",
	"..oaabbbbbbbco..",
	"..oabbbbbbbbco..",
	"..occcccccccco..",
	"..ocorwccorwdo..",
	"..ocorrccorrdo..",
	"..oabbbaabbbco..",
	"..oabbbaabbbco..",
	"..oabbaaccbbco..",
	"..oabbbbbbbbco..",
	"..oaboooooobco..",
	".ooabbbbbbbbcoo.",
	"oaoarbbrrbbrcoco",
	"oaoabrbrrbrbcoco",
	"oboabbrrwrbbcoco",
	"oboabbbrwbbbcodo",
	"oboabbbrwbbbcodo",
	"ocoabbbrrbbbcodo",
	".oocccccccccdoo.",
	".oaabbbbbbbbbco.",
	".occccccccccddo.",
	"..oooooooooooo..",
];

/** From behind: bare stone with a crack, and a line of light down its back. */
const BACK: Grid = [
	...FRONT.slice(0, 5),
	"..oabbbbbbbbco..",
	"..oabbbbcbbbco..",
	"..oabbbccbbbco..",
	"..oabbbcbbbbco..",
	"..oabbccbbbbco..",
	"..oabbcbbbbbco..",
	"..oabbbbbbbbco..",
	"..oabbbrrbbbco..",
	".ooabbbrrbbbcoo.",
	"oaoabbbrrbbbcoco",
	"oaoabbbrrbbbcoco",
	"oboabbbrrbbbcoco",
	"oboabbbrrbbbcodo",
	"oboabbbbbbbbcodo",
	"ocoabbbbbbbbcodo",
	...FRONT.slice(20),
];

/** Looking to the right. */
const SIDE: Grid = [
	"......oooo......",
	".....oaabbo.....",
	"....oaabbbco....",
	"....oabbbbco....",
	"....oabbbbbco...",
	"....oabccccco...",
	"....oabbcorwo...",
	"....oabbcorro...",
	"....oabbbbbbco..",
	"....oabbbbbbcco.",
	"....oabbbbbcoo..",
	"....oabbbbbco...",
	"....oabbbooo....",
	"....oabbbbbco...",
	"...ooaaabbbco...",
	"...ooaaborbco...",
	"...ooabborbco...",
	"...ooabborbco...",
	"...ooabcorbco...",
	"...oobccobbco...",
	"...ooooocccdo...",
	"..oaabbbbbbco...",
	"..occcccccddo...",
	"..ooooooooooo...",
];

/** How the guardian looks. */
export const SENTINEL_LOOK = {
	light: "#a8bcff",
	face: {
		palette: STONE,
		grid: ["..oooo..", ".oaabbo.", "oaabbbco", "occccccd", "orwccrwo", "oabaabco", ".oooooo."],
	},
	held: {
		down: { grid: FRONT, palette: STONE },
		up: { grid: BACK, palette: STONE },
		right: { grid: SIDE, palette: STONE },
		left: { grid: flip(SIDE), palette: STONE },
	},
} as const satisfies AllyLook;
