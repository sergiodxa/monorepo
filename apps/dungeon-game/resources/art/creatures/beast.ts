/**
 * The wolves: a big head with pricked ears, a mane and a bushy tail over four short legs. They crouch
 * before they leap, and the leap stretches the whole body.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { CreatureDrawing, Moment } from "./creature";
import type { Point, Shape } from "./figure";

import { coatsOf } from "./creature";
import { ball, Figure, flat, limb, pixels } from "./figure";

const FRAME = { width: 44, height: 34 } as const;
const FEET: Point = [22, 30];

/** Shuts an eye in pain, or opens it, looking to the right. */
function eyeOf({ isHurt, thrust }: Moment): string[] {
	if (isHurt) return ["o.o", ".o.", "o.o"];
	return thrust < 0 ? ["oo.", "xxo", ".x."] : ["oo.", "xo.", "xo."];
}

/** The wolf from the side. */
function drawSide(figure: Figure, moment: Moment, isIcy: boolean): void {
	let { isHurt, sink, step, thrust } = moment;
	let leap = Math.max(0, thrust);
	let crouch = Math.max(0, -thrust);
	let back = 17 + sink - leap * 3 + crouch * 2;
	let headX = 31 + leap * 3 - crouch * 3 - (isHurt ? 3 : 0);
	let headY = 13 + sink * 0.5 + crouch * 4 - leap * 1;
	let legs = (hip: number, stride: number, isFront: boolean, tones: string): void => {
		let reach = isFront ? leap * 7 : -leap * 6;
		let foot = hip + stride * 3 + reach;
		let lifted = Math.max(0, stride) * 1.5 + leap * (isFront ? 7 : 3);
		figure.draw(
			limb(
				[
					[hip, back + 3],
					[hip + (isFront ? 0 : -1) + reach * 0.5, back + 6 - leap * 2],
					[foot, 28.5 - lifted],
				],
				2.2,
				1.4,
				tones,
			),
			ball(foot + 1, 28.7 - lifted, 2, 1.3, "d"),
		);
	};
	legs(15, -step, false, "cc");
	legs(28, step, true, "cc");
	figure.draw(
		limb(
			[
				[11, back],
				[6, back - 3 - crouch * 3 + leap * 3],
				[3, back - 8 - crouch * 2 + leap * 8],
			],
			2.6,
			1.4,
			"abc",
		),
	);
	let mane: Shape[] = [0, 1, 2, 3].map((index) =>
		flat(
			[
				[13 + index * 4, back - 3],
				[13 + index * 4, back - (isIcy ? 9 : 7)],
				[19 + index * 4, back - 3],
			],
			isIcy ? "d" : "c",
		),
	);
	figure.draw(
		...mane,
		ball(15, back + 1, 6, 4.6, "abc"),
		ball(20, back, 6, 4.2, "abc"),
		ball(26, back, 6, 5.8, "abc"),
	);
	figure.mark(ball(28, back + 3, 3.4, 2.6, "d"));
	legs(13, step, false, "abc");
	legs(26, -step, true, "abc");
	figure.head([headX - 5, headY + 4], () => {
		let isOpen = leap > 0;
		figure.draw(
			flat(
				[
					[headX - 4, headY - 3],
					[headX - 4 - crouch * 3, headY - 10 + crouch * 2],
					[headX + 1, headY - 4],
				],
				"b",
			),
		);
		figure.draw(
			ball(headX, headY, 6, 5.2, "abc"),
			limb(
				[
					[headX + 3, headY + 1],
					[headX + 7, headY + 1.5],
				],
				2.6,
				1.9,
				"ab",
			),
			...(isOpen
				? [
						limb(
							[
								[headX + 2, headY + 4],
								[headX + 6, headY + 5.5],
							],
							1.6,
							1,
							"d",
						),
					]
				: []),
		);
		figure.draw(
			flat(
				[
					[headX - 2, headY - 3],
					[headX - 1 - crouch * 4, headY - 11 + crouch * 3],
					[headX + 4, headY - 3],
				],
				"a",
			),
		);
		figure.mark(ball(headX + 5.5, headY + 2.8, 3, 1.1, "d"));
		if (isOpen) figure.mark(pixels(["wow", "rrr"], Math.floor(headX + 4), Math.floor(headY + 3)));
		figure.mark(
			pixels(["oo", "oo"], Math.round(headX + 7), Math.round(headY - 1)),
			pixels(eyeOf(moment), Math.round(headX), Math.round(headY - 2)),
		);
	});
}

/** The wolf from the front, its head low before its body. */
function drawDown(figure: Figure, moment: Moment, isIcy: boolean): void {
	let { isHurt, sink, step, thrust } = moment;
	let leap = Math.max(0, thrust);
	let crouch = Math.max(0, -thrust);
	let headY = 17 + sink * 0.6 + crouch * 3 + leap * 3;
	figure.draw(
		limb(
			[
				[24, 14],
				[29, 9 + sink],
				[29 + step, 5],
			],
			2.6,
			1.4,
			"abc",
		),
	);
	for (let side of [-1, 1]) {
		figure.draw(ball(22 + side * 5.5, 26, 2.2, 3.5, "cc"));
	}
	figure.draw(
		...[-1, 0, 1].map((index) =>
			flat(
				[
					[19 + index * 3, 12],
					[22 + index * 3, isIcy ? 5 : 7],
					[25 + index * 3, 12],
				],
				isIcy ? "d" : "c",
			),
		),
		ball(22, 16 + sink, 8, 7.5, "abc"),
	);
	for (let side of [-1, 1]) {
		let lifted = Math.max(0, step * side) * 2;
		let foot: Point = [22 + side * (4 + leap * 4), 28.5 - lifted + leap * 2];
		figure.draw(
			limb([[22 + side * 4, 21], foot], 2.2, 1.7, "abc"),
			ball(foot[0], foot[1], 2.4, 1.4, "d"),
		);
	}
	figure.head([22, headY + 5], () => {
		for (let side of [-1, 1]) {
			figure.draw(
				flat(
					[
						[22 + side * 2, headY - 3],
						[22 + side * (6.5 + crouch * 3), headY - 11 + crouch * 4],
						[22 + side * 7, headY - 1],
					],
					"a",
				),
				flat(
					[
						[22 + side * 4, headY - 3],
						[22 + side * (6 + crouch * 2.6), headY - 8 + crouch * 3],
						[22 + side * 6, headY - 2],
					],
					"c",
				),
			);
		}
		figure.draw(ball(22, headY, 7.5, 5.8, "abc"), ball(22, headY + 3.5, 3.8, 3.4 + leap, "db"));
		figure.mark(pixels([".oo.", "oooo", ".oo."].slice(0, 2), 20, Math.round(headY + 1)));
		if (leap > 0) figure.mark(pixels(["oooooo", "wrrrrw", ".rrrr."], 19, Math.round(headY + 4)));
		else figure.mark(pixels(["o..o", ".oo."], 20, Math.round(headY + 4)));
		let eye = isHurt ? ["o.o", ".o.", "o.o"] : ["o..", "xo.", "xxo"];
		let y = Math.round(headY - 3);
		figure.mark(
			pixels(eye, 16, y),
			pixels(
				eye.map((row) => Array.from(row).reverse().join("")),
				25,
				y,
			),
		);
	});
}

/** The wolf from behind, its tail before everything. */
function drawUp(figure: Figure, moment: Moment, isIcy: boolean): void {
	let { sink, step, thrust } = moment;
	let leap = Math.max(0, thrust);
	let crouch = Math.max(0, -thrust);
	let headY = 11 + sink + crouch * 3 - leap * 3;
	figure.head([22, headY + 6], () => {
		for (let side of [-1, 1]) {
			figure.draw(
				flat(
					[
						[22 + side * 2, headY - 3],
						[22 + side * (6 + crouch * 3), headY - 10 + crouch * 3],
						[22 + side * 7, headY],
					],
					"b",
				),
			);
		}
		figure.draw(ball(22, headY, 7, 5.5, "abc"));
	});
	for (let side of [-1, 1]) {
		let lifted = Math.max(0, step * side) * 2;
		figure.draw(
			limb(
				[
					[22 + side * 5, 21],
					[22 + side * (5.5 + leap), 28 - lifted],
				],
				2.6,
				1.7,
				"abc",
			),
			ball(22 + side * (5.5 + leap), 28.5 - lifted, 2.3, 1.4, "d"),
		);
	}
	figure.draw(
		...[-1, 1].map((side) =>
			flat(
				[
					[22 + side * 3, 14],
					[22 + side * 9, isIcy ? 11 : 13],
					[22 + side * 7, 19],
				],
				isIcy ? "d" : "c",
			),
		),
		ball(22, 18 + sink - leap * 2, 7.2, 7.4, "abc"),
	);
	figure.draw(
		limb(
			[
				[22, 19 + sink],
				[22 + step * 2, 23 - crouch * 6],
				[22 + step * 3 + 1, 27 - crouch * 14 - leap * 3],
			],
			2.6,
			1.6,
			"abc",
		),
		ball(23 + step * 3, 27.5 - crouch * 15 - leap * 3, 1.7, 1.7, "d"),
	);
}

/** Draws a wolf; the ice one has a crest of frozen spikes. */
export function drawWolf(moment: Moment, isIcy: boolean): Figure {
	let figure = new Figure(FRAME.width, FRAME.height);
	let draw = { down: drawDown, side: drawSide, up: drawUp }[moment.view];
	draw(figure, moment, isIcy);
	return figure;
}

/** What both wolves share. */
export const WOLVES = { ...FRAME, feet: FEET, shadow: 1.2, rest: "back" } as const;

/** The wolf of the caves. */
export const wolf: CreatureDrawing = {
	...WOLVES,
	draw: (moment) => drawWolf(moment, false),
	palettes: coatsOf(
		{
			a: "#a8a0ac",
			b: "#706878",
			c: "#443c50",
			d: "#e8dcc8",
			e: "#a8a0ac",
			f: "#706878",
			r: "#c83848",
		},
		{ strong: { d: "#c8d0e8" }, rare: { d: "#ffffff" }, "rare-strong": { d: "#ffffff" } },
	),
};

/** The wolf of the frozen underworld. */
export const iceWolf: CreatureDrawing = {
	...WOLVES,
	draw: (moment) => drawWolf(moment, true),
	palettes: coatsOf(
		{ a: "#f0f8ff", b: "#a8cce8", c: "#5c84b4", d: "#58d8f8", x: "#2858c8", r: "#c83848" },
		{ strong: { d: "#ff7868" }, rare: { d: "#ffe078" }, "rare-strong": { d: "#fff0a0" } },
	),
};
