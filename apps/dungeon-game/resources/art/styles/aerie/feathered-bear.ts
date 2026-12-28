/**
 * The Feathered Bear: a round bear under rows of big feathers, whose face is a pale mask with a short dark beak and two
 * plumes swept back. It rises to its full height before both paws come down.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Moment } from "../../creatures/creature";
import type { Point } from "../../creatures/figure";
import type { StyleCreature } from "../look";

import { coatsOf } from "../../creatures/creature";
import { ball, Figure, flat, limb, shaped } from "../../creatures/figure";

/** The size of its drawing, its middle and the line of its feet. */
const SIZE = { width: 72, height: 70 } as const;
const MIDDLE = 36;
const FLOOR = 64;

/** How far it has risen on its hind legs, and how far its paws have come down. */
function liftOf({ isHurt, thrust }: Moment): { rise: number; hit: number } {
	return { rise: isHurt ? 0 : Math.max(0, -thrust), hit: Math.max(0, thrust) };
}

/** A row of broad feathers that hang side by side, the ones at its ends a little higher. */
function drawRow(figure: Figure, [x, y]: Point, wide: number, count: number, key: string): void {
	let size = wide / count;
	let shapes = Array.from({ length: count }, (_, index) => {
		let share = (index + 0.5) / count - 0.5;
		let at: Point = [x + share * wide * 2, y - share * share * 14];
		return flat(
			[
				[at[0] - size, at[1] - 7],
				[at[0] + size, at[1] - 7],
				[at[0] + size, at[1]],
				[at[0] + size * 0.4, at[1] + 4],
				[at[0] - size * 0.4, at[1] + 4],
				[at[0] - size, at[1]],
			],
			key,
		);
	});
	for (let shape of shapes) figure.draw(shape);
}

/** The place at a share of the way between two others. */
function between(from: Point, to: Point, share: number): Point {
	return [from[0] + (to[0] - from[0]) * share, from[1] + (to[1] - from[1]) * share];
}

/** A broad paw with its claws, on the floor or raised. */
function drawPaw(figure: Figure, [x, y]: Point, tone: string, isRaised: boolean): void {
	let way = isRaised ? -1 : 1;
	let at = (across: number, down: number): Point => [x + across, y + down * way];
	for (let across of [-4, 0, 4])
		figure.draw(flat([at(across - 1.5, 2), at(across, 6), at(across + 1.5, 2)], "w"));
	figure.draw(
		flat([at(-3.6, -3.4), at(3.6, -3.4), at(6.6, 0), at(6, 3.4), at(-6, 3.4), at(-6.6, 0)], tone),
	);
	figure.mark(
		limb([at(-2, 1.4), at(-2, 3)], 0.6, 0.6, "c"),
		limb([at(2, 1.4), at(2, 3)], 0.6, 0.6, "c"),
	);
}

/** A leg from its thick shoulder, bent at the elbow, where a tuft of feathers stands out, to a narrow wrist. */
function drawLeg(
	figure: Figure,
	hip: Point,
	paw: Point,
	tones: string,
	bend: number,
	isRaised = false,
): void {
	let middle = between(hip, paw, 0.45);
	let elbow: Point = [middle[0] + bend, middle[1]];
	let way = Math.sign(bend) || 1;
	if (Math.hypot(paw[0] - hip[0], paw[1] - hip[1]) > 12)
		figure.draw(
			flat(
				[
					[elbow[0], elbow[1] - 5],
					[elbow[0] + way * 9, elbow[1] + 1],
					[elbow[0] + way * 3, elbow[1] + 5],
				],
				"c",
			),
		);
	figure.draw(shaped([hip, elbow, between(elbow, paw, 0.5), paw], [7, 3.6, 5.4, 2.6], tones));
	drawPaw(figure, paw, tones === "cc" ? "c" : "b", isRaised);
}

/** A plume over its eye, one bold point swept back. */
function drawPlume(figure: Figure, [x, y]: Point, way: number, droop: number): void {
	figure.draw(
		flat(
			[
				[x - way * 2, y + 3],
				[x + way * 3, y - 4],
				[x + way * 13, y - 7 + droop],
				[x + way * 6, y + 3],
			],
			"d",
		),
	);
}

/** An eye: dark and round with one light, which grows in its anger. */
function drawEye(figure: Figure, [x, y]: Point, { isHurt, isTired, thrust }: Moment): void {
	if (isHurt || isTired) {
		figure.mark(
			limb(
				[
					[x - 2.4, y],
					[x + 2.4, y],
				],
				0.8,
				0.8,
				"k",
			),
		);
		return;
	}
	let glow = thrust === 0 ? 1.4 : 2.2;
	figure.mark(ball(x, y, 3.4, 3.6, "k"), ball(x - 0.4, y - 0.4, glow, glow, "x"));
}

/** Its face from the front: the mask, the eyes far apart and the beak. */
function drawMask(figure: Figure, [x, y]: Point, moment: Moment): void {
	let droop = moment.isHurt || moment.isTired ? 6 : 0;
	figure.draw(ball(x, y, 14.4, 12, "abc"));
	figure.mark(ball(x - 5, y + 1, 7, 8, "y"), ball(x + 5, y + 1, 7, 8, "y"));
	for (let side of [-1, 1]) {
		drawEye(figure, [x + side * 6, y + 0.6], moment);
		drawPlume(figure, [x + side * 5, y - 8], side, droop);
	}
	if (moment.thrust !== 0) figure.mark(ball(x, y + 7.4, 2.4, 2.6, "o"));
	figure.draw(
		flat(
			[
				[x - 2.6, y + 2],
				[x + 2.6, y + 2],
				[x, y + 7],
			],
			"K",
		),
	);
}

/** Its head from the side, with the mask at the front. */
function drawProfile(figure: Figure, [x, y]: Point, moment: Moment): void {
	let droop = moment.isHurt || moment.isTired ? 6 : 0;
	if (moment.thrust !== 0)
		figure.draw(
			flat(
				[
					[x + 9, y + 4],
					[x + 14, y + 8],
					[x + 8, y + 8],
				],
				"K",
			),
		);
	figure.draw(ball(x, y, 13, 12, "abc"));
	figure.mark(ball(x + 6, y + 1, 6.4, 8.4, "y"));
	figure.draw(
		flat(
			[
				[x + 11, y + 0.6],
				[x + 17, y + 4],
				[x + 14.6, y + 6.4],
				[x + 10.6, y + 5.4],
			],
			"K",
		),
	);
	drawEye(figure, [x + 6.4, y + 0.6], moment);
	drawPlume(figure, [x + 3, y - 8], -1, droop);
}

/** It from its side: on its four legs, or upright as a round tower of feathers. */
function drawSide(figure: Figure, moment: Moment): void {
	let { isHurt, isTired, sink, step } = moment;
	let { hit, rise } = liftOf(moment);
	let push = isHurt ? -3 : 0;
	let isUpright = rise > 0;
	let x = 31 + push + hit * 2;
	let y = isUpright ? 43 - rise * 3 : 45 + sink;
	let paw = (far: number): Point => {
		if (isUpright) return [x + 22 - far * 0.4, y - 3 - far * 1.6 - rise * 2];
		if (hit > 0) return [x + 17 + far, FLOOR - 4 - (1 - hit) * 14];
		let stride = far === 0 ? step : -step;
		return [x + 9 + far + stride * 3, FLOOR - 4 - Math.max(0, stride) * 2];
	};
	drawLeg(figure, [x + 3, 54], [x + (isUpright ? 6 : -1) - step * 3, FLOOR - 4], "cc", -3);
	drawLeg(figure, [x + 9, y - 1], paw(4), "cc", -3, isUpright);
	figure.draw(ball(x, y, isUpright ? 14 : 17.6, isUpright ? 17 : 13, "abc"));
	if (isUpright) figure.mark(ball(x + 7, y + 3, 6, 11, "d"));
	let back = x - (isUpright ? 5 : 4);
	drawRow(figure, [back, y + 6], 9, 3, "c");
	drawRow(figure, [back + 1, y - 1], 9, 3, "b");
	drawLeg(figure, [x - 6, 55], [x - 8 + (isUpright ? 5 : 0) + step * 3, FLOOR - 4], "abc", -3);
	let head: Point = [x + (isUpright ? 3 : 11), y - 13 - rise * 9 + hit * 3 + (isTired ? 6 : 0)];
	figure.head([head[0] - 3, head[1] + 8], () => drawProfile(figure, head, moment));
	drawLeg(figure, [x + 5, y + 1], paw(0), "abc", -3, isUpright);
}

/** Its two front paws: under it, over its head, or down before it. */
function drawPaws(figure: Figure, moment: Moment, y: number): void {
	let { step, view } = moment;
	let { hit, rise } = liftOf(moment);
	for (let side of [-1, 1]) {
		let shoulder: Point = [MIDDLE + side * 13, y - 2];
		if (rise > 0)
			drawLeg(figure, shoulder, [MIDDLE + side * 22, y - 10 - rise * 6], "abc", side * 2.6, true);
		else if (view === "up")
			drawLeg(figure, shoulder, [MIDDLE + side * 18, y - 8], "abc", side * 2.6, true);
		else {
			let lifted = Math.max(0, step * side) * 2 + (hit > 0 ? (1 - hit) * 16 : 0);
			drawLeg(
				figure,
				shoulder,
				[MIDDLE + side * (12 - hit * 3), FLOOR - 3.4 - lifted + hit * 1.6],
				"abc",
				side * 2.6,
			);
		}
	}
}

/** It from the front, its face before its body. */
function drawFront(figure: Figure, moment: Moment): void {
	let { isTired, sink, step } = moment;
	let { hit, rise } = liftOf(moment);
	let y = 46 + sink - rise * 6;
	for (let side of [-1, 1])
		drawLeg(
			figure,
			[MIDDLE + side * 9, 53],
			[MIDDLE + side * (15 - rise * 5), FLOOR - 4 - Math.max(0, -step * side) * 2],
			rise > 0 ? "abc" : "cc",
			side * 2.6,
		);
	figure.draw(ball(MIDDLE, y, 18, 13.6 + rise * 4, "abc"));
	figure.mark(ball(MIDDLE, y + 5, 9.6, 8.4 + rise * 3, "d"));
	drawPaws(figure, moment, y);
	let head: Point = [MIDDLE, y - 13 - rise * 6 + hit * 4 + (isTired ? 6 : 0)];
	drawRow(figure, [MIDDLE, head[1] + 11], 14, 5, "c");
	figure.head([MIDDLE, head[1] + 9], () => drawMask(figure, head, moment));
}

/** It from behind, under its three rows of feathers. */
function drawBack(figure: Figure, moment: Moment): void {
	let { isTired, sink, step, thrust } = moment;
	let { hit, rise } = liftOf(moment);
	let y = 45 + sink - rise * 5;
	let head: Point = [MIDDLE, y - 15 - rise * 5 - hit * 2 + (isTired ? 5 : 0)];
	if (thrust !== 0) drawPaws(figure, moment, y);
	figure.draw(ball(MIDDLE, y + 1, 18, 14 + rise * 3, "abc"));
	for (let side of [-1, 1])
		drawLeg(
			figure,
			[MIDDLE + side * 9.6, 54],
			[MIDDLE + side * 11.4, FLOOR - 4 - Math.max(0, step * side) * 2],
			"abc",
			side * 2.6,
		);
	for (let [row, key] of ["c", "b", "c"].entries())
		drawRow(figure, [MIDDLE, y + 11 - row * 7], 11 + row * 2, 3 + row, key);
	figure.head([MIDDLE, head[1] + 9], () => {
		figure.draw(ball(MIDDLE, head[1], 13.6, 11.4, "abc"));
		for (let side of [-1, 1])
			drawPlume(figure, [MIDDLE + side * 5, head[1] - 7], side, isTired ? 6 : 0);
	});
}

/** Draws it in a moment, from the side it is seen. */
function drawBear(moment: Moment): Figure {
	let figure = new Figure(SIZE.width, SIZE.height);
	({ down: drawFront, side: drawSide, up: drawBack })[moment.view](figure, moment);
	return figure;
}

/** The Feathered Bear. */
export const FEATHERED_BEAR: StyleCreature = {
	head: 46,
	drawing: {
		...SIZE,
		feet: [MIDDLE, FLOOR],
		shadow: 2,
		rest: "flat",
		draw: drawBear,
		palettes: coatsOf({
			a: "#d89858",
			b: "#a46438",
			c: "#643834",
			d: "#ffe0a0",
			y: "#fff8e8",
			k: "#38243c",
			K: "#50405c",
			x: "#ffb840",
		}),
	},
};
