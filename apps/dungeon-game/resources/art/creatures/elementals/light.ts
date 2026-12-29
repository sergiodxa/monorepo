/**
 * The being of light: a calm figure that floats, with a robe that ends in the air, wings made of rays and a
 * ring over its head that opens wide when it lets its light go.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { CreatureDrawing, Moment } from "../creature";
import type { Point } from "../figure";

import { coatsOf } from "../creature";
import { ball, curve, Figure, flat, limb, pixels } from "../figure";
import { drawEyes } from "../human";

import { handOf } from "./gesture";
import { drawHollow, drawHorns } from "./wild";

/** The feathers of a wing from the top: where each one points, in turns from the side, and how long it is. */
const FEATHERS = [
	{ turn: -0.17, long: 17 },
	{ turn: -0.08, long: 18 },
	{ turn: 0.01, long: 14 },
	{ turn: 0.09, long: 10 },
] as const;

/** How open the wings are: folded for the signal, wide as the light leaves, and low when it is worn. */
function opennessOf({ isHurt, isTired, thrust }: Moment): number {
	if (thrust !== 0) return thrust > 0 ? 1.2 : 0.62;
	return isHurt || isTired ? 0.7 : 0.94;
}

/** Draws a wing of rays from a shoulder; `spread` is how open it is. */
function drawWing(figure: Figure, [x, y]: Point, side: number, spread: number): void {
	for (let { long, turn } of FEATHERS) {
		let angle = turn * spread * Math.PI * 2;
		let tip: Point = [
			x + side * Math.cos(angle) * long * Math.min(1.15, spread),
			y + Math.sin(angle) * long,
		];
		figure.draw(limb([[x, y], [(x + tip[0]) / 2, (y + tip[1]) / 2], tip], 1.4, 0.4, "Y"));
		figure.mark(
			limb(
				[
					[x, y],
					[(x + tip[0]) / 2, (y + tip[1]) / 2],
				],
				0.7,
				0.4,
				"y",
			),
		);
	}
}

/** Draws the ring over the head, seen from a little above. */
function drawRing(figure: Figure, [x, y]: Point, wide: number): void {
	let points: Point[] = Array.from({ length: 13 }, (_, index) => {
		let angle = (index / 12) * Math.PI * 2;
		return [x + Math.cos(angle) * wide, y + Math.sin(angle) * wide * 0.34];
	});
	figure.draw(limb(points, 0.8, 0.8, "Y"));
}

/** Draws the being of light in a moment, with the horns and the hollow of a wild one when nobody called it. */
export function drawGrace(moment: Moment, isWild = false): Figure {
	let { frame, isHurt, isTired, pose, sink, step, thrust, view } = moment;
	let figure = new Figure(54, 54);
	let [x, floor] = [27, 50];
	if (pose === "fall" && frame === 1) {
		drawRing(figure, [x, floor - 3], 8);
		figure.mark(
			pixels([".w.", "wyw", ".w."], x - 1, floor - 9),
			pixels(["y"], x - 7, floor - 7),
			pixels(["y"], x + 8, floor - 10),
		);
		return figure;
	}
	let isSide = view === "side";
	let bob = (frame % 2 === 0 ? 0 : -1) - (isTired ? -2 : 0);
	let drift = isSide ? -Math.abs(step) * 3 - Math.max(0, thrust) * 2 : step * 1.2;
	let lean = isSide ? 1 + thrust * 1.6 - (isHurt ? 3 : 0) : 0;
	let chest: Point = [x + lean, 28 + sink + bob];
	let spread = opennessOf(moment);

	if (view !== "up") {
		if (isSide) drawWing(figure, [chest[0] - 2, chest[1] - 3], -1, spread);
		else
			for (let side of [-1, 1]) drawWing(figure, [chest[0] + side * 3, chest[1] - 3], side, spread);
	}
	let hem = isSide ? 5 : 7;
	figure.draw(
		flat(
			[
				[chest[0] - 4, chest[1] + 1],
				[chest[0] + 4, chest[1] + 1],
				[x + hem + drift, floor - 9],
				[x + 2 + drift * 1.3, floor - 6],
				[x + drift * 1.8, floor - 2],
				[x - 3 + drift * 1.3, floor - 6],
				[x - hem + drift, floor - 8],
			],
			"y",
		),
	);
	figure.mark(
		limb(
			curve([
				[chest[0] + 1, chest[1] + 2],
				[x + 2 + drift * 0.6, floor - 14],
				[x + 3 + drift, floor - 9],
			]),
			1.4,
			1,
			"Y",
		),
		limb(
			curve([
				[chest[0] - 2, chest[1] + 2],
				[x - 3 + drift * 0.5, floor - 14],
				[x - 3 + drift, floor - 9],
			]),
			1.2,
			0.6,
			"w",
		),
	);

	let arm = (side: number): void => {
		let from: Point = [chest[0] + (isSide ? side : side * 4.6), chest[1] - 4];
		let [dx, dy] = handOf(moment, side);
		let to: Point = [from[0] + dx * 0.8, from[1] + dy * 0.8];
		figure.draw(limb([from, to], 1.9, 2.7, "yyY"));
		figure.mark(ball(to[0], to[1], 1.2, 1.2, "w"));
	};
	if (isSide) arm(-1);
	if (view === "up") for (let side of [-1, 1]) arm(side);
	figure.draw(ball(chest[0], chest[1] - 2, isSide ? 4.6 : 6, 5.4, "wyY"));
	if (view !== "up")
		figure.mark(pixels([".a.", "aYa", ".a."], chest[0] - (isSide ? -1 : 1), chest[1] - 3));
	if (view === "up")
		for (let side of [-1, 1]) drawWing(figure, [chest[0] + side * 2, chest[1] - 3], side, spread);

	let head: Point = [chest[0] + (isSide ? 1.6 : 0), chest[1] - 11.5];
	if (isWild && moment.view !== "up") drawHollow(figure, chest, 3.2, moment);
	figure.head([head[0], head[1] + 5], () => {
		if (isWild) drawHorns(figure, [head[0], head[1] - 2], 4, moment.view);
		let [hx, hy] = head;
		figure.draw(ball(hx, hy, 5, 5, "wyY"));
		figure.mark(
			limb(
				curve([
					[hx + (isSide ? 3 : 4.4), hy - 2.6],
					[hx - (isSide ? 1 : 0), hy - 4.6],
					[hx - 4.6, hy - 1],
					[hx - 4.4, hy + 3],
				]),
				1.3,
				0.8,
				"Y",
			),
		);
		if (view === "up") figure.mark(ball(hx, hy, 4, 4.2, "Y"), ball(hx, hy - 1, 2, 2, "y"));
		else drawEyes(figure, [hx + (isSide ? 1.4 : 0), hy - 0.4], moment, ["a", "a"], 1);
		drawRing(figure, [hx, hy - 8], thrust > 0 ? 8 : 5.4);
	});
	if (view === "down") for (let side of [-1, 1]) arm(side);
	if (isSide) arm(1);
	return figure;
}

/** The being of light a spell calls. */
export const lightElemental: CreatureDrawing = {
	width: 54,
	height: 54,
	feet: [27, 50],
	shadow: 0.7,
	rest: null,
	draw: (moment) => drawGrace(moment),
	palettes: coatsOf({ w: "#ffffff", y: "#fff2c0", Y: "#ffcc60", a: "#a85c20" }),
};
