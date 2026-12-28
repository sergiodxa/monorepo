/**
 * The Rat: a round back over four small feet, ears like two spoons, long teeth and a bare tail. It lifts the
 * tail like a whip before it darts, which is seen from any side.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Moment } from "../../creatures/creature";
import type { Point } from "../../creatures/figure";
import type { StyleCreature } from "../look";

import { coatsOf } from "../../creatures/creature";
import { ball, curve, Figure, flat, limb, pixels } from "../../creatures/figure";
import { flip } from "../../sprite";

/** The room it is drawn in. */
const FRAME = { width: 34, height: 27 } as const;
const FEET: Point = [17, 23];

/** How much it gathers and darts now, each from 0 to 1. */
function effortOf({ isHurt, thrust }: Moment): { gather: number; dart: number } {
	return { gather: isHurt ? 0 : Math.max(0, -thrust), dart: Math.max(0, thrust) };
}

/** The tail through its joints, thinner to its end, with the rings it has all along. */
function drawTail(figure: Figure, places: ReadonlyArray<Point>): void {
	let line = curve(places);
	figure.draw(limb(line, 1.1, 0.6, "de"));
	for (let [index, [x, y]] of line.entries())
		if (index % 2 === 1) figure.mark(ball(x, y, 0.5, 0.5, "f"));
}

/** An ear, round and thin, with the pink of its inside unless it is seen from behind. */
function drawEar(figure: Figure, [x, y]: Point, size: number, isInside: boolean): void {
	figure.draw(ball(x, y, size, size, "abc"));
	if (isInside) figure.mark(ball(x + 0.3, y + 0.4, size - 1.2, size - 1.1, "de"));
}

/** A whisker between two places. */
function drawWhisker(figure: Figure, from: Point, to: Point): void {
	figure.mark(limb([from, to], 0.45, 0.45, "g"));
}

/** Its two long teeth, by the middle of their root and half of their width. */
function drawTeeth(figure: Figure, [x, y]: Point, wide: number, long: number): void {
	figure.draw(
		flat(
			[
				[x - wide, y],
				[x + wide, y],
				[x + wide * 0.8, y + long],
				[x - wide * 0.8, y + long],
			],
			"w",
		),
	);
}

/** Its head from the side: a wedge that ends in the nose, with the teeth under it. */
function drawMuzzle(figure: Figure, [x, y]: Point, moment: Moment): void {
	let { isHurt, isTired } = moment;
	let { dart, gather } = effortOf(moment);
	let gape = dart * 1.2 + (isTired ? 1 : 0);
	drawEar(figure, [x + 0.4, y - 3.6 + gather * 0.6], 2, false);
	if (gape > 0)
		figure.draw(
			limb(
				[
					[x + 1, y + 2],
					[x + 3.6, y + 2.8 + gape],
				],
				1,
				0.6,
				"de",
			),
		);
	drawTeeth(figure, [x + 4.6, y + 1.4], 0.9, 2.4);
	figure.draw(
		ball(x, y, 3.8, 3.3, "abc"),
		limb(
			[
				[x + 1.4, y + 0.4],
				[x + 5.4, y + 1.2],
			],
			2.2,
			1.2,
			"abc",
		),
	);
	figure.mark(ball(x + 6.2, y + 0.8, 0.9, 0.9, "d"));
	drawEar(figure, [x - 2, y - 3.2 + gather * 0.6], 2.7, true);
	figure.mark(
		pixels(isHurt || isTired ? ["oo"] : ["ox", "oo"], Math.round(x + 1), Math.round(y - 1)),
	);
}

/** It from the side. */
function drawSide(figure: Figure, moment: Moment): void {
	let { isHurt, isTired, sink, step } = moment;
	let { dart, gather } = effortOf(moment);
	let push = dart * 2 - gather * 1.4 - (isHurt ? 1.6 : 0);
	let back = 15.8 + sink * 0.5 + gather + dart * 0.6;
	drawTail(figure, [
		[9.6 + push, back + 2],
		[5 - dart - gather * 0.6, back + 3.4 - gather * 4 - dart * 2],
		[3 - dart * 3 + gather, back - 0.6 - gather * 7 - step * 0.7 + (isTired ? 4 : 0)],
		[
			1 - dart * 3 + gather * 5.6,
			back - 3.4 - gather * 8.4 + step * 0.7 + dart * 3 + (isTired ? 8 : 0),
		],
	]);
	let foot = (x: number, stride: number, isFront: boolean, tones: string): void => {
		let reach = stride * 1.7 + dart * (isFront ? 4.6 : -3.4);
		let lifted = Math.max(0, stride) + dart * (isFront ? 2.6 : 0.6);
		let end: Point = [x + push + reach, FEET[1] - 1.2 - lifted];
		figure.draw(
			limb([[x + push, back + 3.4], end], 1.3, 0.8, tones),
			ball(end[0] + 1, end[1] + 0.3, 1.6, 0.9, "de"),
		);
	};
	foot(12.6, -step, false, "cc");
	foot(20, step, true, "cc");
	figure.draw(
		ball(
			12.6 + push - dart * 0.6,
			back + 0.6 - gather * 0.6,
			5.6 + dart * 0.6,
			4.8 - dart * 0.6,
			"abc",
		),
		ball(17.6 + push, back + 1.2, 4.8 + dart * 0.6, 3.8 - dart * 0.4, "abc"),
	);
	figure.mark(ball(16 + push, back + 3.8, 4, 1, "g"));
	foot(10.4, step, false, "bc");
	foot(18, -step, true, "bc");
	let head: Point = [21.8 + push + dart * 1.4, back + 0.4 + (isTired ? 1.4 : 0) + gather * 1.6];
	figure.head([head[0] - 3, head[1] + 1.4], () => drawMuzzle(figure, head, moment));
}

/** Its face from the front: the ears over it, the nose, and the two long teeth. */
function drawFront(figure: Figure, [x, y]: Point, moment: Moment): void {
	let { isHurt, isTired } = moment;
	let { dart, gather } = effortOf(moment);
	for (let side of [-1, 1])
		drawEar(figure, [x + side * (4.6 + gather * 0.7), y - 3.2 + gather], 3, true);
	figure.draw(ball(x, y, 5, 4, "abc"));
	if (dart > 0 || isTired) figure.draw(ball(x, y + 4, 2, 1.8, "f"));
	drawTeeth(figure, [x, y + 3.4], 1.4, 2.8);
	figure.draw(ball(x, y + 2.4, 2.6, 1.8, "gG"));
	figure.mark(ball(x, y + 1.4, 1.1, 0.8, "e"));
	for (let side of [-1, 1]) drawWhisker(figure, [x + side * 2.6, y + 2.6], [x + side * 5.6, y + 2]);
	let eye = isHurt || isTired ? ["oo"] : ["o.", "ox", "oo"];
	let top = Math.round(y - 1.4);
	figure.mark(pixels(eye, Math.round(x - 3), top), pixels(flip(eye), Math.round(x + 1), top));
}

/** Its feet from the front or from behind, spread as it lands. */
function drawPaws(figure: Figure, y: number, apart: number, step: number, dart: number): void {
	for (let side of [-1, 1]) {
		let lifted = Math.max(0, step * side) * 1.4;
		figure.draw(ball(FEET[0] + side * (apart + dart * 1.4), y - lifted, 1.8, 1.1, "de"));
	}
}

/** It from the front. */
function drawDown(figure: Figure, moment: Moment): void {
	let { isTired, sink, step } = moment;
	let { dart, gather } = effortOf(moment);
	let back = 14 + sink * 0.5 + gather * 0.7;
	drawTail(figure, [
		[20, back - 0.6],
		[24.6, back + 0.6 - gather * 4 + (isTired ? 3.4 : 0)],
		[27.4 - gather * 1.4, back - 4 - gather * 5 + step * 0.7 + (isTired ? 7 : 0)],
		[24.6 - gather * 4.6, back - 7 - gather * 3.6 - step * 0.7 + dart * 3 + (isTired ? 13 : 0)],
	]);
	drawPaws(figure, FEET[1] - 1.6, 5.2, -step, 0);
	figure.draw(ball(FEET[0], back + 1.4, 6.8, 5.8, "bc"));
	drawPaws(figure, FEET[1] - 0.8 + dart * 0.6, 3, step, dart);
	let head: Point = [FEET[0], back + gather * 1.8 + dart * 2 + (isTired ? 1.2 : 0)];
	figure.head([head[0], head[1] + 2], () => drawFront(figure, head, moment));
}

/** It from behind: the round of its back with a dark line along it, and the tail before everything. */
function drawUp(figure: Figure, moment: Moment): void {
	let { isHurt, isTired, sink, step } = moment;
	let { dart, gather } = effortOf(moment);
	let pain = isHurt ? 1.2 : 0;
	let back = 15 + sink * 0.5 - dart * 1.4;
	let head: Point = [FEET[0], back - 5 + gather * 1.4 - dart * 1.4 + (isTired ? 1.4 : 0)];
	figure.head([head[0], head[1] + 3], () => {
		for (let side of [-1, 1])
			drawEar(
				figure,
				[FEET[0] + side * (4 + gather * 0.7 + pain), head[1] - 2.2 + gather * 0.7 + pain],
				2.9,
				false,
			);
		figure.draw(ball(head[0], head[1] + 0.8, 4.2, 4, "abc"));
	});
	drawPaws(figure, FEET[1] - 1.4, 4.6, step, dart);
	figure.draw(ball(FEET[0], back + 1.6, 6.6, 6 + dart * 0.6, "abc"));
	for (let [across, down] of [
		[-3, -2],
		[1, 0],
	] as const)
		figure.mark(pixels(["c.c", ".c."], FEET[0] + across, Math.round(back + down)));
	drawTail(figure, [
		[FEET[0], back + 5],
		[FEET[0] + 2 + gather * 3.6, back + 7 - gather * 4],
		[FEET[0] + 5.6 + gather * 3 + step * 0.7, back + 7 - gather * 12],
		[
			FEET[0] + 8 - gather * 3.6,
			back + 4 - gather * 15 - pain * 4 + step * 0.7 + dart * 3 + (isTired ? 3.6 : 0),
		],
	]);
}

/** Draws it in a moment. */
function drawRat(moment: Moment): Figure {
	let figure = new Figure(FRAME.width, FRAME.height);
	let draw = { down: drawDown, side: drawSide, up: drawUp }[moment.view];
	draw(figure, moment);
	return figure;
}

/** The Rat. */
export const RAT: StyleCreature = {
	head: 13,
	drawing: {
		...FRAME,
		feet: FEET,
		shadow: 0.75,
		rest: "back",
		draw: drawRat,
		palettes: coatsOf({
			a: "#b8a08c",
			b: "#7c6860",
			c: "#483c44",
			d: "#ffc4b4",
			e: "#d88c88",
			f: "#94505c",
			g: "#f0e4d0",
			G: "#c0a898",
			x: "#ff5848",
		}),
	},
};
