/**
 * The warrior: a skeleton with a plume and a tabard, who carries a sword and a shield.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Grid } from "../sprite";

import type { AllyLook } from "./look";

import { ALLY_PALETTE, SKULL, walking } from "./bones";

/** A skull with a plume over a tabard. */
const BODY: Grid = [
	"......ottTo.....",
	".....ottttTo....",
	...SKULL,
	"......obbo......",
	"...oottttTToo...",
	"..obottttTToBo..",
	"..obottwwTToBo..",
	"..obottttTToBo..",
	"...oottttTToo...",
	"....ottttTTo....",
];

/** How the warrior looks. */
export const WARRIOR_LOOK = {
	light: "#c0ffe8",
	face: {
		palette: ALLY_PALETTE,
		grid: ["..ottTo.", ".oooooo.", "obbbbbBo", "oeobbeoo", "obbbbbBo", ".obobBo.", "..oooo.."],
	},
	walk: { palette: ALLY_PALETTE, frames: walking(BODY) },
	held: {
		blade: {
			palette: ALLY_PALETTE,
			grid: [
				"...oo...........",
				"oooomoooooooooo.",
				"ohhomwmmmmmmmmMo",
				"oooomMMMMMMMMoo.",
				"...oooooooooo...",
			],
		},
		shield: {
			palette: ALLY_PALETTE,
			grid: [
				"..oooooo..",
				".obbbbbBo.",
				"obttttttBo",
				"obttwwtTBo",
				"obtwoowTBo",
				"obtwoowTBo",
				"obttwwtTBo",
				"obttttTTBo",
				".obttTTBo.",
				"..obTTBo..",
				"...oBBo...",
				"....oo....",
			],
		},
	},
} as const satisfies AllyLook;
