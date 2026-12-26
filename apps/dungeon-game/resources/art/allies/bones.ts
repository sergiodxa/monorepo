/**
 * What the skeletons a spell calls share: bone dressed in the pale green of necromancy, so nobody takes one
 * for a foe, and the walk of those who show their legs.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Grid, Palette } from "../sprite";

import { flip } from "../sprite";

/** Bone, the cloth over it, and the light of what moves them. */
export const ALLY_PALETTE: Palette = {
	o: "#0e2228",
	b: "#f0ecd0",
	B: "#b0a888",
	e: "#7dffe0",
	t: "#2fae96",
	T: "#1c6c68",
	w: "#d0fff0",
	m: "#a8dcd8",
	M: "#5c9ca4",
	h: "#6a4a3a",
};

/** The skull of the warrior and the archer. */
export const SKULL: Grid = [
	"...oobbbbbboo...",
	"..obbbbbbbbbBo..",
	"..obbbbbbbbbBo..",
	".obbbbbbbbbbbBo.",
	".obbooobbooobBo.",
	".obboeobboeobBo.",
	".obbooobbooobBo.",
	"..oBbbboobbbBo..",
	"...oBbbbbbbBo...",
	"...obobobobBo...",
	"....oooooooo....",
];

/** Shins on the floor, and with one foot up. */
const SHINS: Grid = [
	"....obo..oBo....",
	"....obo..oBo....",
	"....obo..oBo....",
	"...obbo..oBBo...",
];
const LIFTED: Grid = [
	"....obo..oBo....",
	"...obbo..oBo....",
	"...oooo..oBo....",
	".........oBBo...",
];

/** The four frames of a walk: the body drops a pixel each time a foot leaves the floor. */
export function walking(body: Grid): Grid[] {
	let low = [".".repeat(16), ...body.slice(0, 19)];
	return [
		[...body, ...SHINS],
		[...low, ...LIFTED],
		[...body, ...SHINS],
		[...low, ...flip(LIFTED)],
	];
}
