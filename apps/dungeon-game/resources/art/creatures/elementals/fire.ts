/**
 * The being of fire: a broad body of embers on a skirt of flames, with fists that burn and a crown of
 * fire that leans against the way it walks.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { CreatureDrawing, Moment } from "../creature";
import type { Figure as FigureOf, Point, Shape } from "../figure";

import { coatsOf } from "../creature";
import { ball, curve, Figure, limb, pixels } from "../figure";
import { drawFlame } from "../forge";
import { drawEyes } from "../human";

/** A tongue that rises from a foot and bends at its tip. */
function tongue([x, y]: Point, tall: number, wide: number, bend: number, tones: string): Shape {
	return limb(
		curve([
			[x, y],
			[x + bend * 0.2, y - tall * 0.5],
			[x + bend, y - tall],
		]),
		wide,
		0.4,
		tones,
	);
}

/** Where the fist that strikes is, from its shoulder, by how far the blow is. */
function fistOf({ step, thrust, view }: Moment, side: number): Point {
	let isStriking = view === "side" ? side > 0 : side === (view === "up" ? 1 : -1);
	if (isStriking && thrust < 0) return [side * (view === "side" ? -5 : 5), -11 * -thrust];
	if (isStriking && thrust > 0) {
		return view === "side" ? [13, 2] : [side * -2, view === "up" ? -8 : 10];
	}
	return [view === "side" ? side * 4 + step * 2 : side * 5, 7 - step * side];
}

/** What is left when it goes out: coals and a last flame. */
function drawAshes(figure: FigureOf, x: number, floor: number): Figure {
	figure.draw(
		ball(x - 6, floor - 1.5, 4, 2, "kK"),
		ball(x + 6, floor - 1.5, 4.4, 2.2, "kK"),
		ball(x, floor - 2.5, 5, 3, "kK"),
	);
	figure.mark(pixels(["r.y", ".r."], x - 2, floor - 4), pixels(["r"], x + 6, floor - 3));
	drawFlame(figure, [x + 1, floor - 5], 2, 1);
	return figure;
}

/** Draws the being of fire in a moment. */
function drawBlaze(moment: Moment): Figure {
	let { frame, isHurt, isTired, pose, sink, step, thrust, view } = moment;
	let figure = new Figure(46, 50);
	let [x, floor] = [23, 46];
	if (pose === "fall" && frame === 1) return drawAshes(figure, x, floor);
	let isSide = view === "side";
	let sway = (frame % 2 === 0 ? 1.6 : -1.6) + step * 1.4;
	let drift = isSide ? -3 - Math.max(0, thrust) * 3 : 0;
	let lean = isSide ? thrust * 2.4 - (isHurt ? 2 : 0) : 0;
	let small = isHurt || isTired ? 0.82 : 1;
	let chest: Point = [x + lean, 30 + sink];

	for (let [key, scale] of [
		["R", 1],
		["r", 0.74],
		["y", 0.42],
	] as const) {
		let skirt = [-8, -3, 3, 8].map((from, index) =>
			limb(
				[
					[chest[0] + from * 0.7 * scale, chest[1] + 3],
					[x + from * scale + drift, floor - 1 - (index % 2 === frame % 2 ? 2 : 0)],
				],
				4.6 * scale,
				1.4 * scale,
				key,
			),
		);
		if (scale === 1) figure.draw(...skirt);
		else figure.mark(...skirt);
	}

	let arm = (side: number): void => {
		let from: Point = [chest[0] + (isSide ? side * 1.5 : side * 9), chest[1] - 5];
		let [dx, dy] = fistOf(moment, side);
		let to: Point = [from[0] + dx, from[1] + dy];
		figure.draw(limb([from, to], 3, 2.4, "rRR"));
		drawFlame(figure, [to[0], to[1] + 1], thrust === 0 ? 3 : 3.8, drift * 0.4 + sway * 0.4);
	};
	if (isSide) arm(-1);
	if (view === "up") for (let side of [-1, 1]) arm(side);
	figure.draw(ball(chest[0], chest[1], isSide ? 7.4 : 9.6, 7.6, "rRR"));
	figure.mark(
		ball(chest[0] + (isSide ? 1 : 0), chest[1] + 0.6, 5.4 * small, 4.8 * small, "r"),
		ball(chest[0] + (isSide ? 1.6 : 0), chest[1] + 1, 3.4 * small, 3 * small, "y"),
	);
	if (view !== "up")
		figure.mark(
			ball(chest[0] + (isSide ? 2 : 0), chest[1] + 1.4, 1.6 * small, 1.6 * small, "w"),
			pixels(["K..", ".KK"], chest[0] - 7, chest[1] - 3),
			pixels(["..K", "KK."], chest[0] + 3, chest[1] - 4),
		);

	let head: Point = [chest[0] + (isSide ? 2 : 0), chest[1] - 12 + (isTired ? 2 : 0)];
	figure.head([head[0], head[1] + 5], () => {
		let crown = (scale: number, key: string): Shape[] => [
			tongue(
				[head[0] - 4 * scale, head[1]],
				10 * scale * small,
				3.4 * scale,
				drift - 2 + sway * 0.6,
				key,
			),
			tongue(
				[head[0] + 4 * scale, head[1]],
				9 * scale * small,
				3.4 * scale,
				drift + 2 + sway * 0.6,
				key,
			),
			tongue([head[0], head[1] - 1], 15 * scale * small, 4.4 * scale, drift + sway, key),
			ball(head[0], head[1], 6.8 * scale, 5.8 * scale, key),
		];
		figure.draw(...crown(1, "R"));
		figure.mark(...crown(0.76, "r"));
		if (view === "up") {
			figure.mark(...crown(0.4, "y"));
			return;
		}
		figure.mark(ball(head[0] + (isSide ? 1.4 : 0), head[1] + 0.6, 4.6, 3.8, "y"));
		drawEyes(figure, [head[0] + (isSide ? 2 : 0), head[1] - 1], moment, ["oo.", "ooo"], 1);
		if (thrust !== 0)
			figure.mark(pixels(["oooo", ".oo."], head[0] - (isSide ? -1 : 2), head[1] + 2));
	});
	if (!isSide && view === "down") for (let side of [-1, 1]) arm(side);
	if (isSide) arm(1);
	return figure;
}

/** The being of fire a spell calls. */
export const fireElemental: CreatureDrawing = {
	width: 46,
	height: 50,
	feet: [23, 46],
	shadow: 1.2,
	rest: null,
	draw: drawBlaze,
	palettes: coatsOf({
		w: "#fff8d0",
		y: "#ffd048",
		r: "#f07828",
		R: "#b83020",
		k: "#7c5048",
		K: "#5a2028",
	}),
};
