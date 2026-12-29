/**
 * The variants of the slime: the same jelly in the color of the place it lives in, with a sign of its power that reads
 * without the color.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { SlimeSpecies } from "~/app/services/game/styles/slimes/species";

import type { Moment } from "../../creatures/creature";
import type { Figure, Point } from "../../creatures/figure";
import type { Grid, Palette } from "../../sprite";

import { coatsOf } from "../../creatures/creature";
import { ball, flat, limb, pixels } from "../../creatures/figure";

import type { Variant, Within } from "./slime";

/** Puts a small grid with its middle on a place. */
export function set(figure: Figure, grid: Grid, [x, y]: Point): void {
	figure.mark(pixels(grid, Math.round(x - grid[0]!.length / 2), Math.round(y - grid.length / 2)));
}

/** Whether a slime is too flat for anything to show inside of it. */
export function isFlat({ frame, pose, thrust }: Moment): boolean {
	return (pose === "fall" && frame === 1) || thrust < -0.8;
}

/** The colors of a variant, whose rare one is of a color no common slime has. */
export function dyed(own: Palette, rare: Palette): Variant["palettes"] {
	return coatsOf(own, { rare: { ...own, ...rare } });
}

/** A bolt that jumps from side to side of the yellow one. */
const BOLT: Grid = ["...zz", "..zz.", ".zzz.", "zzzzz", "..zz.", ".zz..", "zz..."];

/** What sticks out of the yellow one: hairs of light that stand up. */
function drawSparks(figure: Figure, at: Within, { frame }: Moment): void {
	for (let [across, lean] of [
		[-0.62, -0.3],
		[0.1, 0.05],
		[0.66, 0.3],
	] as const) {
		let [x, y] = at(across, across === 0.1 ? 0.96 : 0.74);
		let up = 4.4 + (frame % 2);
		figure.draw(
			flat(
				[
					[x - 1.8, y + 2],
					[x + lean * up * 2, y - up],
					[x + 1.8, y + 2],
				],
				"z",
			),
		);
	}
}

/** A stone caught in the brown one, lit from the upper left. */
const STONE: Grid = [".gg.", "gggh", "ghhh", ".hh."];

/** The skull inside of the gray one, whole and seen from the side. */
const SKULL: Grid = [
	".iiiii.",
	"iiiiiii",
	"iiiiiij",
	"ikkikkj",
	"ikkikkj",
	"iiikiij",
	".iiiij.",
	".ijiji.",
];

/** A long bone with a knob at each end. */
const BONE: Grid = ["ii....", "iii...", ".iii..", "..iii.", "...iij", "....jj"];

/** The crystals that stick out of the teal one, by where each grows from and where its point goes. */
const CRYSTALS = [
	{ from: [-0.5, 0.72], to: [-7, -7], half: 2.6 },
	{ from: [0.05, 0.9], to: [-0.6, -8.6], half: 3 },
	{ from: [0.55, 0.72], to: [6.6, -6], half: 2.4 },
] as const;

/** Draws the crystals, each with a lit side and a shaded one; broken ones are short stumps. */
function drawCrystals(figure: Figure, at: Within, { isBare }: Moment): void {
	for (let { from, half, to } of CRYSTALS) {
		let [x, y] = at(from[0], from[1]);
		let [far, high] = isBare ? [to[0] * 0.2, to[1] * 0.25] : to;
		let tip: Point = [x + far, y + high];
		figure.draw(
			flat([[x - half, y + 3], [x + far * 0.5 - half, y + high * 0.6], tip, [x + 0.6, y + 3]], "i"),
			flat([[x, y + 3], tip, [x + far * 0.5 + half, y + high * 0.5], [x + half, y + 3]], "j"),
		);
	}
}

/** The bands of the sand one, which bend as it leans. */
function drawBands(figure: Figure, at: Within): void {
	for (let [up, key] of [
		[0.62, "a"],
		[0.44, "g"],
		[0.24, "a"],
	] as const)
		figure.mark(
			limb(
				[at(-0.62, up), at(-0.2, up + 0.07), at(0.22, up - 0.04), at(0.6, up + 0.03)],
				0.9,
				0.9,
				key,
			),
		);
}

/** The slimes of the first styles, and the golden one. */
export const VARIANTS = {
	"yellow-slime": {
		palettes: dyed(
			{ a: "#fff6a0", b: "#ecc830", c: "#a47818", z: "#fffef0" },
			{ a: "#d4e8ff", b: "#7cb0f4", c: "#3c60b4" },
		),
		isEmpty: true,
		behind: drawSparks,
		inside(figure, at, moment) {
			if (!isFlat(moment)) set(figure, BOLT, at(moment.view === "side" ? 0.3 : 0.08, 0.46));
		},
	},
	"brown-slime": {
		palettes: dyed(
			{ a: "#c89868", b: "#8c5c3c", c: "#54342c", g: "#b8b0a4", h: "#787078" },
			{ a: "#e8b8a8", b: "#c0705c", c: "#7c3838" },
		),
		isEmpty: true,
		behind(figure, at) {
			let [x, y] = at(0.3, 0.92);
			figure.draw(ball(x, y, 3.4, 2.8, "gh"));
		},
		inside(figure, at, moment) {
			if (isFlat(moment)) return;
			for (let place of [
				[-0.42, 0.34],
				[0.12, 0.58],
				[0.46, 0.28],
			] as const)
				set(figure, STONE, at(place[0], place[1]));
		},
	},
	"gray-slime": {
		palettes: dyed(
			{ a: "#d4d4dc", b: "#94949c", c: "#54545f", i: "#fffbe8", j: "#c8bca0", k: "#2c2c38" },
			{ a: "#e0c8f0", b: "#a484c4", c: "#60487c" },
		),
		isEmpty: true,
		inside(figure, at, moment) {
			if (isFlat(moment)) return;
			set(figure, BONE, at(-0.46, 0.34));
			let isAway = moment.view === "up";
			set(figure, isAway ? BONE : SKULL, at(moment.view === "side" ? 0.34 : 0.2, 0.5));
		},
	},
	"crystal-slime": {
		palettes: dyed(
			{ a: "#a8e4ec", b: "#3c94ac", c: "#1c4c6c", i: "#f0d8ff", j: "#a468e0" },
			{ i: "#fff0b0", j: "#f0a030" },
		),
		behind: drawCrystals,
	},
	"sand-slime": {
		palettes: dyed(
			{ a: "#fff0c8", b: "#dcb880", c: "#94704c", g: "#b88c5c" },
			{ a: "#ffd8c0", b: "#e89070", c: "#984838", g: "#c06850" },
		),
		isEmpty: true,
		inside: drawBands,
	},
	"wine-slime": {
		palettes: dyed({ a: "#e87890", b: "#902848", c: "#501838", p: "#f8d068" }, { b: "#385890" }),
		isEmpty: true,
		inside(figure, at, moment) {
			if (isFlat(moment)) return;
			let [x, y] = at(0.1, 0.44);
			figure.mark(
				flat(
					[
						[x - 3.4, y],
						[x, y - 4.6],
						[x + 3.4, y],
						[x, y + 4.6],
					],
					"p",
				),
				flat(
					[
						[x - 1.8, y],
						[x, y - 2.6],
						[x + 1.8, y],
						[x, y + 2.6],
					],
					"a",
				),
			);
		},
	},
	"indigo-slime": {
		palettes: dyed(
			{ a: "#8c9cf0", b: "#3c4498", c: "#20245c", p: "#fff0c8", q: "#d0a870" },
			{ b: "#983c50" },
		),
		behind(figure, at) {
			let [x, y] = at(0.06, 0.86);
			figure.draw(
				flat(
					[
						[x - 6, y + 4],
						[x + 2, y - 9],
						[x + 6, y + 4],
					],
					"p",
				),
			);
			figure.mark(
				limb(
					[
						[x - 3.6, y - 0.4],
						[x + 4, y - 1.8],
					],
					0.6,
					0.6,
					"q",
				),
			);
		},
	},
	"golden-slime": {
		palettes: dyed({ a: "#fffcd0", b: "#ffd848", c: "#d08818", z: "#fffef0" }, {}),
		isEmpty: true,
		inside(figure, at, moment) {
			if (!isFlat(moment))
				figure.mark(
					limb([at(-0.5, 0.2), at(0.02, 0.72)], 1.5, 1.5, "a"),
					limb([at(-0.18, 0.18), at(0.24, 0.6)], 0.7, 0.7, "a"),
				);
			let [x, y] = at(0.5, moment.frame % 2 === 0 ? 0.76 : 0.66);
			figure.mark(ball(x, y, 0.7, 2.2, "z"), ball(x, y, 2.2, 0.7, "z"));
		},
	},
} as const satisfies Readonly<Partial<Record<SlimeSpecies, Variant>>>;
