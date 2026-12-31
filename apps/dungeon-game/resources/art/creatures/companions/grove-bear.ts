/**
 * The bear nature calls. Part of the beasts of the grove.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { CreatureDrawing, Moment } from "../creature";
import type { Point } from "../figure";

import { Figure, ball, limb, pixels } from "../figure";

import { coatOf } from "./coat-of";
import { drawGarland } from "./draw-garland";

/** A leg of the bear: a thick pillar with a paw and its pale claws, toward a side. */
function drawPaw(figure: Figure, from: Point, to: Point, side: number): void {
	figure.draw(
		limb([from, to], 4.6, 3.8, "abc"),
		ball(to[0] + side * 1.2, to[1] + 1, 4.4, 2.9, "bc"),
	);
	for (let claw of [-1, 1]) {
		figure.mark(
			ball(
				to[0] + side * 4 + (side === 0 ? claw * 2.4 : 0),
				to[1] + 1.6 + (side === 0 ? 0.8 : claw * 1.1),
				0.8,
				0.7,
				"D",
			),
		);
	}
}

/** The face of the bear: a wide head with round ears, a pale muzzle and a black nose. */
function drawBearHead(
	figure: Figure,
	[x, y]: Point,
	{ isHurt, isTired, thrust, view }: Moment,
): void {
	let isRoaring = thrust !== 0 && !isHurt;
	let isShut = isHurt || isTired;
	figure.head([x, y + 5], () => {
		let ears = view === "side" ? [-5, 1.5] : [-6.4, 6.4];
		for (let ear of ears)
			figure.draw(ball(x + ear, y - 6.4, 2.9, 2.8, "bc"), ball(x + ear, y - 6, 1.3, 1.3, "D"));
		figure.draw(ball(x, y, 8.4, 7.4, "abc"));
		if (view === "up") return;
		if (view === "side") {
			figure.draw(ball(x + 6.6, y + 2.2, 4.6, 3.4, "Dd"));
			figure.mark(ball(x + 10, y + 0.8, 1.7, 1.4, "n"));
			if (isRoaring) figure.mark(pixels(["wrrw", ".rr."], Math.round(x + 5), Math.round(y + 3)));
			figure.mark(pixels(isShut ? ["oo"] : ["xo", "xo"], Math.round(x + 1), Math.round(y - 2)));
			return;
		}
		figure.draw(ball(x, y + 3.2, 4.8, 3.5, "Dd"));
		figure.mark(ball(x, y + 1.6, 2, 1.4, "n"));
		if (isRoaring) figure.mark(pixels(["wrrw", ".rr."], Math.round(x - 2), Math.round(y + 4)));
		figure.mark(pixels(isShut ? ["oo"] : ["ox", "ox"], Math.round(x - 5), Math.round(y - 2)));
		figure.mark(pixels(isShut ? ["oo"] : ["xo", "xo"], Math.round(x + 3), Math.round(y - 2)));
	});
}

/** The bear from the side: it stands up before its blow, and drops with its whole weight on a paw. */
function drawBearSide(figure: Figure, moment: Moment): void {
	let { isHurt, sink, step, thrust } = moment;
	let rears = Math.max(0, -thrust) * (isHurt ? 0.4 : 1);
	let drops = Math.max(0, thrust);
	let y = 27 + sink;
	let hips: Point = [20 + rears * 3, y + 1];
	let chest: Point = [34 - rears * 5 + drops * 3, y - rears * 10 + drops * 2];
	let paw = (side: number): Point => {
		let stands: Point = [36 + step * side * 4, 39];
		let up: Point = [43, y - 13 - side * 2];
		let down: Point = [47, 38 - side];
		if (drops > 0) return down;
		return [stands[0] + (up[0] - stands[0]) * rears, stands[1] + (up[1] - stands[1]) * rears];
	};
	drawPaw(figure, [hips[0] + 3, y + 5], [hips[0] + 4 + step * 3, 39], 1);
	drawPaw(figure, [chest[0] + 2, chest[1] + 4], paw(-1), 1);
	figure.draw(ball(hips[0] - 11, y - 3, 2.8, 2.6, "bc"));
	figure.draw(
		ball(hips[0], hips[1], 11.5, 10.4, "abc"),
		limb([hips, [chest[0], chest[1]]], 9.6, 9.4, "abc"),
		ball(chest[0] - 2, chest[1] - 3, 9.4, 8.6, "abc"),
	);
	drawPaw(figure, [hips[0] - 3, y + 5], [hips[0] - 4 - step * 3, 39.6], 1);
	let head: Point = [
		chest[0] + 9 + drops * 2,
		chest[1] - 5 - rears * 3 + drops * 4 + (moment.isTired ? 3 : 0),
	];
	drawBearHead(figure, head, moment);
	drawPaw(figure, [chest[0], chest[1] + 4], paw(1), 1);
	drawGarland(
		figure,
		[
			[head[0] - 9, head[1] - 4],
			[head[0] - 8, head[1] + 3],
			[head[0] - 4, head[1] + 8.6],
			[head[0] + 1, head[1] + 9.4],
		],
		[head[0] - 5, head[1] + 7.4],
	);
}

/** The bear from the front or from behind, wide as a door. */
function drawBearFront(figure: Figure, moment: Moment): void {
	let { isHurt, sink, step, thrust, view } = moment;
	let isUp = view === "up";
	let rears = Math.max(0, -thrust) * (isHurt ? 0.4 : 1);
	let drops = Math.max(0, thrust);
	let y = 26 + sink - rears * 6 + drops * 2;
	let x = 28;
	for (let side of [-1, 1])
		drawPaw(figure, [x + side * 7, y + 7], [x + side * 8, 39 - Math.max(0, -step * side) * 2], 0);
	let arms = () => {
		for (let side of [-1, 1]) {
			let rest: Point = [x + side * 11, 38.6 - Math.max(0, step * side) * 2.4];
			let up: Point = [x + side * 16, y - 9];
			let down: Point = [x + side * 7, isUp ? y - 4 : 41];
			let to: Point =
				drops > 0
					? down
					: [rest[0] + (up[0] - rest[0]) * rears, rest[1] + (up[1] - rest[1]) * rears];
			drawPaw(figure, [x + side * 10.5, y], to, 0);
		}
	};
	if (isUp) arms();
	figure.draw(ball(x, y + 1, 13.4, 12.4, "abc"));
	if (isUp) figure.draw(ball(x, y + 11, 3, 2.6, "bc"));
	else {
		if (rears > 0.3) figure.mark(ball(x, y + 4, 7, 6.4, "d"));
		arms();
	}
	let head: Point = [
		x,
		y - (isUp ? 9 : 5) + drops * (isUp ? -2 : 3) - rears * 3 + (moment.isTired ? 3 : 0),
	];
	let garland = () =>
		drawGarland(
			figure,
			[
				[x - 9, head[1] + 4],
				[x - 5, head[1] + 8],
				[x, head[1] + 9.4],
				[x + 5, head[1] + 8],
				[x + 9, head[1] + 4],
			],
			[x + 5, head[1] + 7.6],
		);
	if (isUp) {
		drawBearHead(figure, head, moment);
		garland();
		return;
	}
	garland();
	drawBearHead(figure, head, moment);
}

/** The bear nature calls. */
export const groveBear: CreatureDrawing = {
	width: 58,
	height: 50,
	feet: [28, 42],
	shadow: 1.7,
	rest: "flat",
	draw: (moment) => {
		let figure = new Figure(58, 50);
		if (moment.view === "side") drawBearSide(figure, moment);
		else drawBearFront(figure, moment);
		return figure;
	},
	palettes: coatOf({
		a: "#b07c44",
		b: "#80502c",
		c: "#543224",
		d: "#c49460",
		D: "#ecd09c",
		n: "#2c1a1c",
		r: "#d85858",
	}),
};
