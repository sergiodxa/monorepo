/**
 * The Weaver: a long robe of silk that hides whether she walks, a bare mask with eyes where a face has none, and
 * four thin arms with a thread always between them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Moment } from "../../creatures/creature";
import type { Point } from "../../creatures/figure";
import type { StyleCreature } from "../look";

import { coatsOf } from "../../creatures/creature";
import { ball, choose, Figure, flat, limb } from "../../creatures/figure";

/** Where each arm bends and ends from her shoulder, on her right side: the upper pair and the lower one. */
function handsOf({ frame, isHurt, isTired, thrust, view }: Moment): readonly [Point, Point][] {
	let sway = frame % 2;
	if (isHurt || isTired)
		return [
			[
				[9, 2],
				[12, 12 - sway],
			],
			[
				[6, 8],
				[7, 13],
			],
		];
	let up = Math.max(0, -thrust);
	let out = Math.max(0, thrust);
	let down = view === "up" ? -1 : 1;
	return [
		[
			[11 + up - out * 3, -5 - up * 3 + out * 6],
			[14 + up * 2 - out * 9, -13 - up * 5 + sway + out * (11 + down * 8)],
		],
		[
			[10 - out * 2, 4 - up * 2],
			[15 + up - out * 7, -2 - up * 6 - sway + out * (6 + down * 6)],
		],
	];
}

/** An arm as thin as the leg of a spider, with a claw at its end. */
function drawArm(figure: Figure, from: Point, bend: Point, end: Point): void {
	figure.draw(limb([from, bend, end], 1.3, 0.8, "de"), ball(bend[0], bend[1], 1.5, 1.5, "de"));
}

/** Her mask: smooth and long, with two eyes and four more over them, under a hood of silk. */
function drawMask(figure: Figure, [x, y]: Point, { isHurt, view }: Moment): void {
	let isSide = view === "side";
	figure.draw(
		ball(x - (isSide ? 1 : 0), y - 0.6, 7, 7.4, "abc"),
		flat(
			[
				[x - 6 - (isSide ? 1 : 0), y - 3],
				[x - (isSide ? 4 : 0), y - 13],
				[x + 6 - (isSide ? 1 : 0), y - 3],
			],
			"a",
		),
	);
	if (view === "up") {
		for (let down of [-3, 0.6, 4])
			figure.mark(
				limb(
					[
						[x - 5.4, y + down],
						[x, y + down + 1.6],
						[x + 5.4, y + down],
					],
					0.5,
					0.5,
					"c",
				),
			);
		return;
	}
	let front = isSide ? 2.4 : 0;
	figure.draw(ball(x + front, y + 1, isSide ? 4 : 4.6, 6, "wm"));
	let eyes: Point[] = isSide
		? [
				[2, 1],
				[1, -2],
				[2.8, -3.2],
			]
		: [
				[-2, 1],
				[2, 1],
				[-1.4, -1.8],
				[1.4, -1.8],
				[-2.6, -3.4],
				[2.6, -3.4],
			];
	for (let [index, [across, down]] of eyes.entries()) {
		let isLarge = index < (isSide ? 1 : 2);
		let tall = choose(0.7, [isHurt, 0.4], [isLarge, 1.4]);
		figure.mark(ball(x + front + across, y + down, isLarge ? 1.2 : 0.7, tall, isHurt ? "o" : "x"));
	}
}

/** Draws her in a moment: she opens her arms over her head to weave, and brings them down together to throw. */
function drawWeaver(moment: Moment): Figure {
	let { isHurt, isTired, sink, step, thrust, view } = moment;
	let figure = new Figure(60, 54);
	let isSide = view === "side";
	let x = 30 + (isSide ? choose(thrust * 2, [isHurt, -2]) : 0);
	let shoulder = 24 + sink + (isTired ? 2 : 0);
	let hem = 47;
	let hands = handsOf(moment);
	let arms = (sides: ReadonlyArray<number>) => {
		for (let side of sides)
			for (let [index, [bend, end]] of hands.entries()) {
				let from: Point = [x + side * (isSide ? 1 : 4), shoulder + index * 4];
				let wide = isSide && side < 0 ? 0.75 : 1;
				let place = ([across, down]: Point): Point => [
					x + side * across * wide + (isSide ? Math.max(0, thrust) * 9 : 0),
					from[1] + down,
				];
				drawArm(figure, from, place(bend), place(end));
			}
		if (sides.length < 2 || isHurt || isTired) return;
		let [, high] = hands[0]!;
		let sag = shoulder + high[1] + (thrust > 0 ? 2 : 6);
		figure.mark(
			limb(
				[
					[x - high[0], shoulder + high[1]],
					[x, sag],
					[x + high[0], shoulder + high[1]],
				],
				0.5,
				0.5,
				"w",
			),
		);
	};
	if (view !== "down") arms(isSide ? [-1] : [-1, 1]);
	let sway = step * 1.4;
	figure.draw(
		flat(
			[
				[x - 4.6, shoulder - 3],
				[x + 4.6, shoulder - 3],
				[x + 7, shoulder + 10],
				[x + 11 + sway, hem - 1],
				[x + 6 + sway, hem - 2.4],
				[x + 2 + sway, hem],
				[x - 3 + sway, hem - 2.2],
				[x - 7 + sway, hem],
				[x - 11 + sway, hem - 1.6],
				[x - 7, shoulder + 10],
			],
			"b",
		),
		flat(
			[
				[x - 4.6, shoulder - 3],
				[x - 1, shoulder - 3],
				[x - 3.4, shoulder + 11],
				[x - 6 + sway, hem - 1],
				[x - 11 + sway, hem - 1.6],
				[x - 7, shoulder + 10],
			],
			"a",
		),
		flat(
			[
				[x + 3, shoulder - 3],
				[x + 4.6, shoulder - 3],
				[x + 7, shoulder + 10],
				[x + 11 + sway, hem - 1],
				[x + 6 + sway, hem - 2.4],
				[x + 4, shoulder + 10],
			],
			"c",
		),
	);
	for (let down of [5, 9, 13])
		figure.mark(
			limb(
				[
					[x - 4.6 - down * 0.2, shoulder + down],
					[x, shoulder + down + 1.8],
					[x + 4.6 + down * 0.2, shoulder + down],
				],
				0.5,
				0.5,
				"c",
			),
		);
	figure.head([x, shoulder - 1], () => {
		drawMask(figure, [x + (isSide ? 1 : 0), shoulder - 7 + (isTired ? 1.6 : 0)], moment);
	});
	if (view === "down") arms([-1, 1]);
	if (isSide) arms([1]);
	return figure;
}

/** The Weaver. */
export const WEAVER: StyleCreature = {
	head: 42,
	drawing: {
		width: 60,
		height: 54,
		feet: [30, 47],
		shadow: 1.1,
		rest: "side",
		draw: drawWeaver,
		palettes: coatsOf({
			a: "#d8e0ff",
			b: "#98a0d0",
			c: "#585c90",
			d: "#a85070",
			e: "#642c4c",
			f: "#401c34",
			m: "#c8bcc8",
			x: "#e02848",
		}),
	},
};
