/**
 * What the chandeliers of the castle look like: hanging from the dark by a chain, swinging as the chain gives way, and in
 * pieces on the floor. Each stands on the point of the floor it hangs over.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Point } from "../../creatures/figure";
import type { Effect } from "../../spells/effect";
import type { Palette } from "../../sprite";
import type { StyleEffects } from "../look";

import { ball, flat, limb } from "../../creatures/figure";
import { animate } from "../../spells/effect";

/** How high over the floor the ring of a chandelier hangs, in units. */
export const HUNG = 46;

/** Old gold, wax and fire, and the shade it leaves on the floor. */
const GOLD: Palette = {
	o: "#1c1018",
	a: "#ffe08c",
	b: "#c88c38",
	c: "#7c4c2c",
	w: "#fff4dc",
	W: "#d0b890",
	f: "#fffbd0",
	r: "#ff9c3c",
	d: "#0c061070",
	D: "#0c061048",
};

/** Where each candle stands on the ring, the far ones first. */
const CANDLES: ReadonlyArray<Point> = [
	[-9, -3],
	[9, -3],
	[-15, 0],
	[15, 0],
	[-6, 3.4],
	[6, 3.4],
];

/** Draws one that hangs, leaning to a side by some units and with its flames in one of two shapes. */
function drawHung(effect: Effect, lean: number, flicker: number): void {
	let [x, y] = [lean, -HUNG];
	effect.draw(
		limb(
			[
				[lean * 0.2, y - 32],
				[x, y - 12],
			],
			1.2,
			1.2,
			"bc",
		),
	);
	for (let side of [-1, 1])
		effect.draw(
			limb(
				[
					[x, y - 12],
					[x + side * 14, y - 1],
				],
				0.9,
				0.9,
				"bc",
			),
		);
	effect.draw(ball(x, y - 12, 2.6, 2.2, "abc"));
	drawRing(effect, [x, y]);
	for (let [index, [across, down]] of CANDLES.entries())
		drawCandle(effect, [x + across, y + down], (index + flicker) % 2);
}

/** Draws the ring: a band of gold seen from a little below, open in the middle. */
function drawRing(effect: Effect, [x, y]: Point): void {
	let places = Array.from({ length: 25 }, (_, index): Point => {
		let turn = (index / 24) * Math.PI * 2;
		return [x + Math.cos(turn) * 15, y + Math.sin(turn) * 4];
	});
	effect.draw(limb(places, 1.9, 1.9, "abc"));
}

/** Draws a candle with its flame, by the point of the ring it stands on. */
function drawCandle(effect: Effect, [x, y]: Point, flicker: number): void {
	effect.draw(
		flat(
			[
				[x - 1.5, y - 5],
				[x + 1.5, y - 5],
				[x + 1.5, y],
				[x - 1.5, y],
			],
			"w",
		),
	);
	effect.mark(
		ball(x, y - 7.4 - flicker * 0.6, 1.6, 2.6 + flicker * 0.6, "r"),
		ball(x, y - 6.9, 0.8, 1.5, "f"),
	);
}

/** The effects. */
export const CHANDELIER_EFFECTS: StyleEffects = {
	/** The shade it leaves on the floor, which tells where it would land. */
	"castle/chandelier-shade": animate(
		{ width: 52, height: 28, anchor: [26, 14], frames: 1, rate: 1, loops: true },
		GOLD,
		(effect) => {
			effect.mark(ball(0, 0, 16, 7.4, "D"), ball(0, 0, 11, 5, "d"));
		},
	),
	"castle/chandelier": animate(
		{ width: 48, height: 94, anchor: [24, 86], frames: 2, rate: 5, loops: true },
		GOLD,
		(effect, frame) => drawHung(effect, 0, frame),
	),
	/** It swings from side to side, wider than any draught would have it. */
	"castle/chandelier-creaks": animate(
		{ width: 60, height: 94, anchor: [30, 86], frames: 4, rate: 11, loops: true },
		GOLD,
		(effect, frame) => drawHung(effect, [-4, 0, 4, 0][frame]!, frame % 2),
	),
	/** What is left of it: the ring bent on the floor, and candles that went out. */
	"castle/chandelier-broken": animate(
		{ width: 56, height: 34, anchor: [28, 20], frames: 1, rate: 1, loops: true },
		GOLD,
		(effect) => {
			effect.mark(ball(0, 2, 20, 7, "D"));
			drawRing(effect, [-1, 0]);
			for (let [[x, y], [far, down]] of [
				[
					[-17, 4],
					[5, 1.6],
				],
				[
					[8, 6],
					[5, -1.4],
				],
				[
					[13, -4],
					[4, 2],
				],
			] as const)
				effect.draw(
					limb(
						[
							[x, y],
							[x + far, y + down],
						],
						1.4,
						1.4,
						"wW",
					),
				);
			effect.draw(
				limb(
					[
						[-6, -2],
						[-1, 2],
						[4, 0],
						[7, 3],
					],
					1,
					1,
					"bc",
				),
			);
		},
	),
	/** The gold and the dust that fly as it breaks. */
	"castle/chandelier-breaks": animate(
		{ width: 72, height: 48, anchor: [36, 30], frames: 5, rate: 14, loops: false },
		GOLD,
		(effect, frame) => {
			let far = 9 + frame * 5;
			for (let index = 0; index < 9; index++) {
				let turn = (index / 9) * Math.PI * 2 + 0.3;
				let [x, y] = [Math.cos(turn) * far, Math.sin(turn) * far * 0.5 - (4 - frame) * 1.6];
				let size = 3.2 - frame * 0.5;
				if (index % 3 === 0) effect.mark(ball(x, y, size, size, "r"));
				else effect.draw(ball(x, y, size, size * 0.8, "ab"));
			}
		},
	),
};
