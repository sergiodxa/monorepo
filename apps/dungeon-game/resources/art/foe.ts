/**
 * The foes' drawings and the colors that tell a common one from a stronger or a rare one. Archers and
 * guards are the skeleton carrying something else, and the bat is a figure of its own.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Foe } from "~/app/services/game/types";

import type { Grid, Palette } from "./sprite";

import { flip, ink } from "./sprite";

/** A skeleton without its shins. */
const SKELETON: Grid = [
	"................",
	".....oooooo.....",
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
	"......obbo......",
	"...oobbbbbBoo...",
	"..obooobboooBo..",
	"..obobbbbbBoBo..",
	"..obooobboooBo..",
	"...o.obbbBo.o...",
	"....obbooBBo....",
];

/** Standing shins. */
const SHINS: Grid = [
	"....obo..oBo....",
	"....obo..oBo....",
	"....obo..oBo....",
	"...obbo..oBBo...",
];

/** Shins with one foot up. */
const STEP: Grid = ["....obo..oBo....", "...obbo..oBo....", "...oooo..oBo....", ".........oBBo..."];

/** Drops the figure a pixel, as its weight shifts on each step. */
function step(shins: Grid): Grid {
	return [".".repeat(16), ...SKELETON.slice(0, 19), ...shins];
}

/** The walk, in four frames. */
export const SKELETON_FRAMES: ReadonlyArray<Grid> = [
	[...SKELETON, ...SHINS],
	step(STEP),
	[...SKELETON, ...SHINS],
	step(flip(STEP)),
];

/** An arm thrown outwards with the shield in its hand. */
const ARM_OUT: Grid = [
	".....ooo.",
	"...oobbbo",
	"ooobbbbo.",
	"bbbbbooo.",
	"ooooo....",
	"o........",
	"o........",
];

/** The first row of the skeleton's shoulders, and the column its right arm starts at. */
const SHOULDER = { row: 14, column: 11 } as const;

/** The skeleton's walk with its right arm thrown outwards, and room for it on both sides. */
const OFF_BALANCE = SKELETON_FRAMES.map((frame, index) => {
	let { column, row } = SHOULDER;
	let shoulder = row + (index % 2);
	let body = frame.map((line, y) => {
		let isArm = y >= shoulder && y < shoulder + 5;
		return `....${isArm ? line.slice(0, column).padEnd(16, ".") : line}....`;
	});
	return ink(
		body,
		shoulder - 3,
		ARM_OUT.map((line) => ".".repeat(column + 4) + line),
	);
});

/** A guard off balance, by the side of the screen its shield arm is on. */
export const GUARD_FRAMES: Readonly<Record<"left" | "right", ReadonlyArray<Grid>>> = {
	right: OFF_BALANCE,
	left: OFF_BALANCE.map(flip),
};

/** The looks a foe can have. */
export type FoeCoat = "common" | "strong" | "rare" | "rare-strong";

/** Bone colors, and the light in the eyes. */
export const FOE_PALETTES: Readonly<Record<FoeCoat, Palette>> = {
	common: { o: "#1d1626", b: "#ece3cd", B: "#b3a48f", e: "#ffcf5a" },
	strong: { o: "#120f1d", b: "#7f8fb0", B: "#4f5a80", e: "#ff4b4b" },
	rare: { o: "#2b1038", b: "#b7f5e0", B: "#5cb8bd", e: "#ff6be0" },
	"rare-strong": { o: "#2b1038", b: "#e6b8ff", B: "#9a6bd0", e: "#ffe26b" },
};

/** A bat's round body and face, between its wings. */
const BAT_BODY: Grid = [
	".o......o.",
	"obo....obo",
	"obboooobBo",
	"obbbbbbbBo",
	"oboebbeobo",
	"oboobboobo",
	"obbbbbbbBo",
	"oBBooooBBo",
	".oBbBBbBo.",
	"..oBBBBo..",
	"...oooo...",
];

/** The left wing raised. */
const WING_UP: Grid = [
	".oo....",
	"obbo...",
	"obBbo..",
	"obBBbo.",
	"oBbBBbo",
	"oBbBBBb",
	"oBooBBb",
	".o.oBBo",
	"....oo.",
];

/** The left wing stretched out. */
const WING_OUT: Grid = [
	".......",
	".......",
	".......",
	".oooooo",
	"obbbbbb",
	"oBBbBBb",
	"oBBbBBB",
	"oBooBBB",
	".o..oBo",
	".....o.",
];

/** The left wing beating down. */
const WING_DOWN: Grid = [
	".......",
	".......",
	".......",
	".......",
	"....ooo",
	"..oobbb",
	".obbBbB",
	"obBBbBB",
	"obBbBBo",
	"obBbBo.",
	"oBooo..",
	"oBo....",
	".o.....",
];

/** Joins a bat from one wing and its mirror, with the body as many pixels down as the wings are up. */
function bat(wing: Grid, drop: number): Grid {
	let side = ".".repeat(7);
	let wings = Array.from({ length: 14 }, (_, y) => {
		let left = wing[y] ?? side;
		return left + ".".repeat(10) + flip([left])[0]!;
	});
	return ink(
		wings,
		drop,
		BAT_BODY.map((row) => side + row + side),
	);
}

/** A bat's wingbeat, in four frames. */
export const BAT_FRAMES: ReadonlyArray<Grid> = [
	bat(WING_UP, 2),
	bat(WING_OUT, 1),
	bat(WING_DOWN, 0),
	bat(WING_OUT, 1),
];

/** Fur colors. Only the common bat differs from the bones, so rare and strong read alike anywhere. */
export const BAT_PALETTES: Readonly<Record<FoeCoat, Palette>> = {
	...FOE_PALETTES,
	common: { o: "#1d1626", b: "#d98a86", B: "#8c4560", e: "#ffe06a" },
};

/** A figure drawn all in one color, for the instant a hit lands. */
export const FLASH: Palette = { o: "#ffffff", b: "#ffffff", B: "#ffffff", e: "#ffffff" };

/** The look of a foe. */
export function coatOf(foe: Pick<Foe, "strong" | "rare">): FoeCoat {
	if (foe.rare) return foe.strong ? "rare-strong" : "rare";
	return foe.strong ? "strong" : "common";
}
