/**
 * The shadow: a lean and bent body of darkness with long claws, two slanted eyes and nothing under it but
 * the dark it comes out of. A pale edge keeps it apart from the floor.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { CreatureDrawing, Moment } from "../creature";
import type { Point } from "../figure";

import { coatsOf } from "../creature";
import { ball, curve, Figure, limb, pixels } from "../figure";
import { drawEyes } from "../human";

import { handOf } from "./gesture";

/** Draws a hand with its three claws, that point the way the arm goes. */
function drawClaws(figure: Figure, from: Point, to: Point, long: number): void {
	let angle = Math.atan2(to[1] - from[1], to[0] - from[0]);
	for (let turn of [-0.5, 0, 0.5]) {
		let tip: Point = [to[0] + Math.cos(angle + turn) * long, to[1] + Math.sin(angle + turn) * long];
		figure.draw(limb([to, tip], 1.2, 0.3, "x"));
	}
}

/** Draws the shadow in a moment. */
function drawShade(moment: Moment): Figure {
	let { frame, isHurt, isTired, pose, sink, step, thrust, view } = moment;
	let figure = new Figure(58, 48);
	let [x, floor] = [29, 44];
	if (pose === "fall" && frame === 1) {
		figure.draw(ball(x, floor - 1.5, 10, 2.6, "VK"));
		figure.mark(ball(x - 2, floor - 2, 5, 1, "P"), pixels(["x..x"], x - 2, floor - 5));
		return figure;
	}
	let isSide = view === "side";
	let sway = (frame % 2 === 0 ? 1.4 : -1.4) + step * 1.6;
	let drift = isSide ? -Math.abs(step) * 4 - Math.max(0, thrust) * 5 : 0;
	let lean = isSide ? 4 + thrust * 4 - (isHurt ? 4 : 0) : 0;
	let chest: Point = [x + lean, 26 + sink + (isTired ? 2 : 0)];

	for (let index of [-1, 1, 0]) {
		let toe: Point = [x + index * 6 + sway * (index === 0 ? 1 : -0.6) + drift, floor - 1];
		let middle: Point = [x + index * 3.4 + lean * 0.4 + drift * 0.3, floor - 9];
		figure.draw(limb(curve([[chest[0], chest[1] + 3], middle, toe]), 4.8, 0.5, "PVK"));
	}
	let arm = (side: number): void => {
		let from: Point = [chest[0] + (isSide ? side : side * 7), chest[1] - 4];
		let [dx, dy] = handOf(moment, side);
		let to: Point = [from[0] + dx * 1.15, from[1] + dy * 1.25 + 1];
		let elbow: Point = [
			(from[0] + to[0]) / 2 + (isSide ? -2 : side * 3),
			(from[1] + to[1]) / 2 - 1,
		];
		figure.draw(limb(curve([from, elbow, to]), 2.6, 1.5, "PVK"));
		drawClaws(figure, elbow, to, thrust === 0 ? 4 : 6.4);
	};
	if (isSide) arm(-1);
	if (view === "up") for (let side of [-1, 1]) arm(side);
	figure.draw(ball(chest[0], chest[1] - 2, isSide ? 5.6 : 8.4, 6, "PVK"));

	let head: Point = [chest[0] + (isSide ? 4 : 0), chest[1] - 9 + (isTired ? 2 : 0)];
	figure.head([head[0], head[1] + 4], () => {
		let [hx, hy] = head;
		for (let side of isSide ? [0] : [-1, 1]) {
			let back = isSide ? -11 + drift * 0.6 : side * 9;
			let root: Point = [hx + (isSide ? -2 : side * 3.6), hy - 2];
			let bend: Point = [hx + back * 0.7, hy - 7];
			figure.draw(limb(curve([root, bend, [hx + back + sway, hy - 14]]), 2.8, 0.3, "PVK"));
		}
		figure.draw(ball(hx, hy, isSide ? 5.6 : 6, 5.2, "PVK"));
		if (view === "up") return;
		drawEyes(figure, [hx + (isSide ? 1.6 : 0), hy - 1], moment, ["x..", ".xx"], 1);
	});
	if (view === "down") for (let side of [-1, 1]) arm(side);
	if (isSide) arm(1);
	return figure;
}

/** The shadow a spell calls. */
export const shadow: CreatureDrawing = {
	width: 58,
	height: 48,
	feet: [29, 44],
	shadow: 0.6,
	rest: null,
	draw: drawShade,
	palettes: coatsOf({ P: "#8c5cc8", V: "#50308c", K: "#2e1854", x: "#f0b0ff" }),
};
