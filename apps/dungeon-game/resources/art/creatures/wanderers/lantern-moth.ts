/**
 * The lantern moth. Part of those who wander the dungeon.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { CreatureDrawing, Moment } from "../creature";
import type { Point, Shape } from "../figure";

import { coatsOf } from "../creature";
import { Figure, ball, curve, flat, limb, pixels } from "../figure";

/** Half of the moth's wings, spread to a side as far as a beat takes them. */
function wingsOf([x, y]: Point, side: number, beat: number): Shape[] {
	let tip: Point = [x + side * (18 - beat * 3), y - 9 - beat * 7];
	let low: Point = [x + side * (12 - beat * 2), y + 11 - beat * 5];
	return [
		flat([[x + side * 2, y + 1], [x + side * 11, y + 1], low, [x + side * 5, y + 8]], "c"),
		flat(
			[
				[x + side * 2, y - 3],
				[x + side * 7, y - 6 - beat * 4],
				[x + side * (13 - beat * 2), y - 11 - beat * 6],
				tip,
				[x + side * (19 - beat * 2), y - 3 - beat * 5],
				[x + side * (14 - beat * 2), y + 3 - beat * 4],
				[x + side * 7, y + 4],
			],
			"b",
		),
	];
}

/** The moth's wings with the eye drawn on each, which stares when they open. */
function drawWings(figure: Figure, at: Point, beat: number, sides: ReadonlyArray<number>): void {
	let [x, y] = at;
	for (let side of sides) {
		figure.draw(...wingsOf(at, side, beat));
		let eye: Point = [x + side * (12 - beat), y - 3 - beat * 5];
		figure.mark(
			ball(eye[0], eye[1], 3.6, 3.6, "a"),
			ball(eye[0], eye[1], 2.2, 2.2, "e"),
			pixels(["w"], Math.round(eye[0] - 1), Math.round(eye[1] - 1)),
			ball(x + side * 9, y + 6 - beat * 3, 1.6, 1.6, "a"),
		);
	}
}

/** The lantern the moth carries: bright while it attacks, and nearly out when it is tired or hurt. */
function drawLantern(figure: Figure, [x, y]: Point, { isHurt, isTired, thrust }: Moment): void {
	let isOut = isHurt || isTired;
	let size = 5 + Math.abs(thrust) * 1.2;
	if (thrust !== 0 && !isOut) figure.mark(ball(x, y, size + 3.4, size + 3.4, "G"));
	figure.draw(
		limb(
			[
				[x - 3, y - size - 1],
				[x + 3, y - size - 1],
			],
			1.2,
			1.2,
			"k",
		),
		ball(x, y, size, size, isOut ? "G" : "g"),
		limb(
			[
				[x - 3, y + size + 0.5],
				[x + 3, y + size + 0.5],
			],
			1.2,
			1.2,
			"k",
		),
	);
	figure.mark(ball(x, y + 0.5, size * 0.5, size * 0.62, isOut ? "g" : "h"));
	for (let side of [-1, 1]) {
		figure.mark(
			limb(
				[
					[x + side * size * 0.7, y - size + 1],
					[x + side * size * 0.7, y + size - 1],
				],
				0.5,
				0.5,
				"k",
			),
		);
	}
}

/** The moth: wide wings with an eye on each, a collar of fur, feathered horns and its lantern. */
function drawMoth(moment: Moment): Figure {
	let { frame, isHurt, isTired, pose, sink, thrust, view } = moment;
	let figure = new Figure(56, 52);
	let gather = Math.max(0, -thrust);
	let burst = Math.max(0, thrust);
	let isMoving = pose === "idle" || pose === "walk" || isTired;
	let beat = isMoving ? 1 - (frame % 2) * 1.2 : 1.2 * gather - burst * 0.4;
	if (isHurt) beat = -0.4;
	let [x, y]: Point = [28 + (view === "side" ? burst * 3 : 0), 21 + sink - gather * 2 + burst * 3];
	let isSide = view === "side";
	let isUp = view === "up";
	if (!isUp) drawWings(figure, [x - (isSide ? 3 : 0), y], beat, isSide ? [-1] : [-1, 1]);
	let hangs: Point = [x - (isSide ? 2 : 0) - gather * (isSide ? 2 : 0), y + 16];
	figure.draw(limb([[x, y + 4], hangs], 4.6, 1.6, "def"));
	drawLantern(figure, [hangs[0], hangs[1] + 5], moment);
	figure.draw(ball(x, y + 1, 5.4, 5, "def"));
	if (isUp) drawWings(figure, [x, y], beat, [-1, 1]);
	let front: Point = [x + (isSide ? 4 : 0), y - 5];
	figure.head([front[0], front[1] + 4], () => {
		let horns = isSide ? [1, 1.7] : [-1, 1];
		for (let side of horns) {
			let tip: Point = [front[0] + side * 7, front[1] - 9 + burst * 2];
			figure.draw(
				limb(
					curve([[front[0] + side * 2, front[1] - 3], [front[0] + side * 3, front[1] - 8], tip]),
					1.6,
					0.7,
					"de",
				),
			);
		}
		figure.draw(ball(front[0], front[1], 5.6, 5, "def"));
		if (isUp) return;
		let eyes = isSide ? [2] : [-3, 3];
		for (let side of eyes) {
			figure.mark(ball(front[0] + side, front[1], 1.9, 2.4, isHurt ? "f" : "x"));
			if (!isHurt) {
				figure.mark(pixels(["w"], Math.round(front[0] + side - 1), Math.round(front[1] - 2)));
			}
		}
	});
	if (isSide) {
		let raised = beat;
		figure.draw(
			flat(
				[
					[x + 1, y - 2],
					[x - 4, y - 11 - raised * 5],
					[x - 14, y - 12 - raised * 6],
					[x - 16, y - 2 - raised * 4],
					[x - 6, y + 4],
				],
				"b",
			),
		);
		let eye: Point = [x - 9, y - 5 - raised * 4];
		figure.mark(
			ball(eye[0], eye[1], 3.4, 3.4, "a"),
			ball(eye[0], eye[1], 2, 2, "e"),
			pixels(["w"], Math.round(eye[0] - 1), Math.round(eye[1] - 1)),
		);
	}
	return figure;
}

/** The lantern moth. */
export const lanternMoth: CreatureDrawing = {
	width: 56,
	height: 52,
	feet: [28, 48],
	shadow: 1,
	lift: 6,
	rest: "flat",
	draw: drawMoth,
	palettes: coatsOf({
		a: "#f0c8a0",
		b: "#a86070",
		c: "#6c3458",
		d: "#fff0d8",
		e: "#c8a080",
		f: "#806058",
		g: "#ffc048",
		G: "#d87830",
		h: "#fffbd0",
		k: "#584048",
		x: "#302848",
	}),
};
