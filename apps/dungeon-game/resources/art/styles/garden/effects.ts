/**
 * What the Wild Garden and its monsters are drawn with: the briars asleep, budding and up, the stumps that hold
 * them, what hides each plant and the pollen of the pink slime.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Palette } from "../../sprite";
import type { StyleEffects } from "../look";

import { ball, flat, limb } from "../../creatures/figure";
import { animate, around, scatter } from "../../spells/effect";

import { CACTUS_EFFECTS } from "./cactus-effects";
import { MANDRAKE_EFFECTS } from "./mandrake-effects";

/** The colors of a briar, its thorns, its buds and the stumps it grows from. */
const BRIAR: Palette = {
	o: "#1c1424",
	a: "#a8c860",
	b: "#5c8840",
	c: "#345030",
	t: "#fff0c0",
	p: "#ffd8e8",
	q: "#ff80b0",
	r: "#c03870",
	y: "#ffe070",
	h: "#e8bc84",
	m: "#a87850",
	d: "#68463c",
	s: "#0a081870",
};

/** The colors of a closed trap among its leaves. */
const TRAP: Palette = {
	o: "#1d1626",
	a: "#b0e070",
	b: "#5ca850",
	c: "#2f6850",
	e: "#c84c88",
	f: "#702858",
	w: "#fff8dc",
};

/** The colors of the pollen. */
const POLLEN: Palette = { y: "#ffe070", w: "#fff8c8", p: "#ffb0d0" };

/** The effects. */
export const GARDEN_EFFECTS: StyleEffects = {
	...CACTUS_EFFECTS,
	...MANDRAKE_EFFECTS,
	/** A stump by its foot, with the root of the briar around it. */
	"garden/stump": animate(
		{ width: 24, height: 22, anchor: [12, 16], frames: 1, rate: 1, loops: true },
		BRIAR,
		(effect) => {
			effect.mark(ball(0, 1.6, 9, 2.8, "s"));
			effect.draw(
				ball(-6, 0.6, 3, 1.8, "md"),
				ball(6, 0.8, 3, 1.8, "md"),
				flat(
					[
						[-6, -8],
						[6, -8],
						[7, 1.6],
						[-7, 1.6],
					],
					"m",
				),
				flat(
					[
						[2, -8],
						[6, -8],
						[7, 1.6],
						[3, 1.6],
					],
					"d",
				),
				ball(0, -8, 6, 2.6, "h"),
			);
			effect.mark(ball(0, -8, 3.2, 1.3, "m"), ball(0, -8, 1.6, 0.6, "h"));
			effect.draw(
				limb(
					[
						[-7, -1.6],
						[0, -3.4],
						[7, -5],
					],
					1.4,
					1.2,
					"ab",
				),
			);
		},
	),
	/** A piece of briar asleep on the floor, along a row. */
	"garden/briar-x": animate(
		{ width: 20, height: 10, anchor: [10, 5], frames: 1, rate: 1, loops: true },
		BRIAR,
		(effect) => {
			effect.draw(
				limb(
					[
						[-8.6, 0.6],
						[-4, -1.2],
						[0, 0.8],
						[4, -1],
						[8.6, 0.6],
					],
					1.5,
					1.5,
					"bc",
				),
			);
			effect.mark(ball(-4, -2.6, 0.8, 0.8, "t"), ball(4, 1, 0.8, 0.8, "t"));
		},
	),
	/** The same piece along a column. */
	"garden/briar-y": animate(
		{ width: 10, height: 20, anchor: [5, 10], frames: 1, rate: 1, loops: true },
		BRIAR,
		(effect) => {
			effect.draw(
				limb(
					[
						[0.6, -8.6],
						[-1.2, -4],
						[0.8, 0],
						[-1, 4],
						[0.6, 8.6],
					],
					1.5,
					1.5,
					"bc",
				),
			);
			effect.mark(ball(-2.4, -4, 0.8, 0.8, "t"), ball(1.8, 3, 0.8, 0.8, "t"));
		},
	),
	/** A bud: shut, swollen, half open and open, a frame for each part of the warning. */
	"garden/bud": animate(
		{ width: 18, height: 18, anchor: [9, 10], frames: 4, rate: 1, loops: false },
		BRIAR,
		(effect, frame) => {
			if (frame < 2) {
				let size = 2 + frame * 1.2;
				effect.draw(ball(0, -1, size, size * 1.3, "pqr"));
				effect.mark(ball(0, size * 0.7, size * 0.9, 1, "b"));
				return;
			}
			let far = frame === 2 ? 2.6 : 4.2;
			for (let petal = 0; petal < 5; petal++) {
				let [x, y] = around(petal / 5 + 0.05, far, 0.86);
				effect.draw(ball(x, y - 1, 2.6, 2.4, frame === 2 ? "qqr" : "pqr"));
			}
			effect.draw(ball(0, -1, 2, 1.8, "y"));
		},
	),
	/** Thorny canes that spring up from a middle, lower at first and as they go down. */
	"garden/thorns": animate(
		{ width: 28, height: 30, anchor: [14, 24], frames: 3, rate: 1, loops: false },
		BRIAR,
		(effect, frame) => {
			let tall = [7, 14, 18][frame]!;
			effect.mark(ball(0, 1, 9, 2.4, "s"));
			for (let [index, lean] of [-7, 6.4, 0].entries()) {
				let bend = index % 2 === 0 ? -2 : 2;
				let top = tall * (index === 2 ? 1 : 0.82);
				let from = lean * 0.4;
				for (let [share, side] of [
					[0.35, -1],
					[0.55, 1],
					[0.78, -1],
				] as const) {
					let x = from + (lean - from) * share + bend * Math.sin(share * Math.PI);
					let y = -top * share;
					effect.draw(
						flat(
							[
								[x, y - 1.6],
								[x + side * 4.2, y - 2.2],
								[x, y + 1.6],
							],
							"t",
						),
					);
				}
				effect.draw(
					limb(
						[
							[from, 0.6],
							[from + (lean - from) * 0.5 + bend, -top * 0.5],
							[lean, -top],
						],
						2,
						0.9,
						"abc",
					),
				);
			}
		},
	),
	/** A trap shut tight between its leaves, that swallows now and then. */
	"garden/snap-plant-hidden": animate(
		{ width: 36, height: 26, anchor: [18, 20], frames: 12, rate: 6, loops: true },
		TRAP,
		(effect, frame) => {
			let swell = [0, 0.5, 1, 0.4][frame] ?? 0;
			for (let side of [-1, 1])
				effect.draw(
					flat(
						[
							[0, 1],
							[side * 8, -6.4],
							[side * 14, -2.4],
							[side * 9, 2],
						],
						side < 0 ? "b" : "c",
					),
				);
			effect.draw(ball(0, -5 - swell * 0.6, 6.4 + swell, 6.4 + swell, "abc"));
			effect.mark(
				limb(
					[
						[-5.4, -6],
						[0, -4],
						[5.4, -6],
					],
					0.9,
					0.9,
					"f",
				),
			);
			for (let x of [-3.4, 0, 3.4]) effect.mark(ball(x, -4 - Math.abs(x) * 0.3, 0.8, 1.3, "w"));
			effect.draw(
				flat(
					[
						[-9, 2.4],
						[-4, -3],
						[2, 2.6],
					],
					"a",
				),
				flat(
					[
						[-1, 2.6],
						[5, -2.4],
						[10, 2.4],
					],
					"b",
				),
			);
		},
	),
	/** The pollen around a slime, drawn for a reach of thirty units: grains that turn slowly as they fall. */
	"garden/pollen": animate(
		{ width: 72, height: 60, anchor: [36, 36], frames: 6, rate: 6, loops: true },
		POLLEN,
		(effect, frame) => {
			for (let index = 0; index < 30; index++) {
				let far = 8 + scatter(index, 1) * 22;
				let [x, y] = around(scatter(index, 2) + frame * 0.012, far, 0.72);
				let lift = scatter(index, 3) * 12 - frame * 0.5;
				let size = 0.8 + scatter(index, 4) * 0.9;
				effect.mark(ball(x, y - lift, size, size, "yywp"[index % 4]!));
			}
		},
	),
};
