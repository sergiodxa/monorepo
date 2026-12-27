/**
 * The Banshee: a woman of cold light whose hair never comes down, in a dress torn to ribbons with nothing under it.
 * She draws her breath with her hands on her head, and screams with her arms open.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Moment } from "../../creatures/creature";
import type { Point } from "../../creatures/figure";
import type { StyleCreature } from "../look";

import { coatsOf } from "../../creatures/creature";
import { ball, choose, curve, Figure, flat, limb, pixels } from "../../creatures/figure";

/** The locks of her hair: where each one starts, and how far it goes, seen from the front. */
const LOCKS: ReadonlyArray<readonly [x: number, y: number, out: number, up: number]> = [
	[-4, 3, -10, 16],
	[-5, 1, -15, 9],
	[-5, -3, -17, 0],
	[-3, -5, -13, -9],
	[3, -5, 10, -12],
	[5, -3, 16, -3],
	[5, 1, 16, 7],
	[4, 3, 11, 15],
];

/** Her hair, which floats as if under water and is thrown back as she screams. */
function drawHair(figure: Figure, [x, y]: Point, { frame, step, thrust, view }: Moment): void {
	let wave = (frame % 2 === 0 ? 1.4 : -1.4) + step;
	let wild = choose(1, [thrust > 0, 1.2], [thrust < 0, 0.85]);
	for (let [index, [fromX, fromY, out, up]] of LOCKS.entries()) {
		let sway = index % 2 === 0 ? wave : -wave;
		let away = view === "side" ? out * 0.5 - 9 : out;
		let end: Point = [x + away * wild, y + up * wild + sway];
		let middle: Point = [x + (fromX + away) * 0.5, y + (fromY + up) * 0.5 - sway];
		figure.draw(limb(curve([[x + fromX * 0.8, y + fromY], middle, end]), 3.4, 0.8, "def"));
	}
}

/** The dress from her shoulders down, which ends in ribbons over the floor. */
function drawDress(figure: Figure, x: number, top: number, { frame, step, view }: Moment): void {
	let wave = (frame % 2 === 0 ? 1.2 : -1.2) + step;
	let drift = view === "side" ? -4 : 0;
	let hem = [-9, -5, -1.5, 2, 5.5, 9].map((at, index): Point => [
		x + at + drift + (index % 2 === 0 ? wave : -wave),
		top + (index % 2 === 0 ? 25 : 20),
	]);
	let corners: Point[] = [
		[x + 4, top],
		[x - 4, top],
		[x - 3.4, top + 8],
		...hem,
		[x + 3.4, top + 8],
	];
	let shade: Point[] = [
		[x + 4, top],
		[x + 0.6, top],
		[x + 1, top + 9],
		...hem.slice(3),
		[x + 3.4, top + 8],
	];
	figure.draw(flat(corners, "b"), flat(shade, "c"));
	figure.mark(
		limb(
			[
				[x - 2.6, top + 1],
				[x - 2, top + 8],
				[x - 6 + drift, top + 19],
			],
			0.9,
			0.7,
			"a",
		),
		limb(
			[
				[x - 3.4, top + 8.4],
				[x + 3.4, top + 8.4],
			],
			0.9,
			0.9,
			"g",
		),
	);
}

/** Her face: hollow eyes that weep light, and a mouth that opens as far as it can. */
function drawFace(figure: Figure, [x, y]: Point, { isHurt, isTired, thrust, view }: Moment): void {
	figure.draw(ball(x, y, 5.6, 6, "abb"));
	if (view === "up") {
		figure.draw(ball(x, y - 1, 6, 6, "def"));
		return;
	}
	let way = view === "side" ? 2 : 0;
	figure.draw(ball(x - way * 0.8, y - 4.2, 6, 3, "de"));
	let lit = isHurt || isTired ? "k" : "x";
	let eye = ["kk", `k${lit}`, `.${isHurt ? "." : "x"}`];
	let left = Math.round(x + way);
	if (view === "side") figure.mark(pixels(eye, left, Math.round(y - 2)));
	else
		figure.mark(
			pixels(eye, left - 4, Math.round(y - 2)),
			pixels(["kk", `${lit}k`, `${isHurt ? "." : "x"}.`], left + 2, Math.round(y - 2)),
		);
	let tall = choose(0.9, [thrust > 0, 2.8], [thrust < 0, 1.2]);
	figure.mark(ball(x + way * 1.2, y + 2.4 + tall * 0.4, thrust > 0 ? 2.2 : 1.4, tall, "k"));
}

/** Draws her in a moment. */
function drawBanshee(moment: Moment): Figure {
	let { isHurt, sink, thrust, view } = moment;
	let figure = new Figure(64, 60);
	let isSide = view === "side";
	let [x, top] = [32, 25 + sink + (thrust > 0 ? -1 : 0)];
	let lean = isSide ? choose(1, [isHurt, -2], [thrust > 0, 3], [thrust < 0, -1]) : 0;
	let head: Point = [x + lean, top - 7 + (moment.isTired ? 2 : 0)];
	let hands = choose<Point>(
		[7, 11],
		[thrust < 0, [5.5, -6]],
		[thrust > 0, [14, -1]],
		[isHurt, [9, 5]],
	);
	let drawArms = (): void => {
		for (let side of isSide ? [0.4, 1] : [-1, 1]) {
			let [out, down] = hands;
			let hand: Point = [x + lean + side * out, top + down + (isSide && side < 1 ? 2 : 0)];
			let elbow: Point = [
				x + lean + side * (out * 0.6 + (thrust < 0 ? 4 : 1)),
				top + down * 0.4 + 3,
			];
			let start: Point = [x + side * (isSide ? 1 : 4), top + 2];
			figure.draw(
				limb([start, elbow, hand], 1.8, 1.3, "abc"),
				ball(hand[0], hand[1], 1.8, 1.8, "ab"),
			);
		}
	};
	if (view !== "up") drawHair(figure, head, moment);
	if (view === "up") drawArms();
	drawDress(figure, x, top, moment);
	figure.head([head[0], top], () => drawFace(figure, head, moment));
	if (view === "up") drawHair(figure, head, moment);
	else drawArms();
	return figure;
}

/** The Banshee. */
export const BANSHEE: StyleCreature = {
	head: 42,
	drawing: {
		width: 64,
		height: 60,
		feet: [32, 52],
		shadow: 0.7,
		rest: "flat",
		draw: drawBanshee,
		palettes: coatsOf({
			a: "#f4fcff",
			b: "#a8d8e8",
			c: "#5c8cb8",
			d: "#e8ecf8",
			e: "#a8a8d8",
			f: "#646ca8",
			g: "#7c5ca8",
			k: "#1c1c3c",
			x: "#58e8ff",
		}),
	},
};
