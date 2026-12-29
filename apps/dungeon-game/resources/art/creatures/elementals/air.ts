/**
 * The being of air: a funnel that stands on its tip and opens into shoulders, with arms of wind, a crest
 * that streams behind and leaves that turn around it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { CreatureDrawing, Moment } from "../creature";
import type { Point, Shape } from "../figure";

import { coatsOf } from "../creature";
import { ball, curve, Figure, limb, pixels } from "../figure";
import { drawEyes } from "../human";

import { handOf } from "./gesture";
import { drawHollow, drawHorns } from "./wild";

/** The rings of the funnel from its foot up, and how far apart they are. */
const RINGS = { count: 7, apart: 3.4 } as const;

/** A leaf that turns around the body; the ones behind it are hidden by whoever draws first. */
function leafAt([x, y]: Point, turn: number, far: number): Shape {
	let angle = turn * Math.PI * 2;
	return pixels(["L.", "lL"], x + Math.cos(angle) * far - 1, y + Math.sin(angle) * far * 0.35);
}

/** Draws the being of air in a moment, with the horns and the hollow of a wild one when nobody called it. */
export function drawGale(moment: Moment, isWild = false): Figure {
	let { frame, isHurt, isTired, pose, sink, step, thrust, view } = moment;
	let figure = new Figure(48, 50);
	let [x, floor] = [24, 46];
	if (pose === "fall" && frame === 1) {
		figure.draw(ball(x, floor - 2, 9, 2.4, "ab"), ball(x + 1, floor - 5, 5, 2, "ab"));
		figure.mark(leafAt([x, floor - 6], 0.1, 10), leafAt([x, floor - 9], 0.55, 8));
		return figure;
	}
	let isSide = view === "side";
	let spin = (frame + (pose === "walk" ? 1 : 0)) * 0.25;
	let lean = isSide ? 1.5 + thrust * 3 - (isHurt ? 4 : 0) : 0;
	let drop = sink + (isTired ? 3 : 0);

	figure.mark(leafAt([x, 34], spin + 0.6, 14), leafAt([x, 24], spin + 0.75, 16));
	let rings = Array.from({ length: RINGS.count }, (_, level) => {
		let share = level / (RINGS.count - 1);
		let sway = Math.sin((share * 1.2 + spin) * Math.PI * 2) * 2 * (1 - share);
		let half = 2.4 + share ** 1.2 * (isSide ? 6.4 : 8.6);
		let middle: Point = [x + sway + lean * share, floor - 2 - level * RINGS.apart + drop * share];
		return { half, middle, turn: spin + level * 0.21 };
	});
	for (let { half, middle } of rings) figure.draw(ball(middle[0], middle[1], half, 2.9, "abc"));
	for (let { half, middle, turn } of rings) {
		let along = Math.cos(turn * Math.PI * 2) * half * 0.55;
		figure.mark(
			limb(
				[
					[middle[0] + along - 2.4, middle[1] - 0.4],
					[middle[0] + along + 2.4, middle[1] - 0.4],
				],
				0.6,
				0.6,
				"w",
			),
		);
	}
	let top = rings.at(-1)!;
	let chest: Point = [top.middle[0], top.middle[1] - 3];
	let arm = (side: number): void => {
		let from: Point = [chest[0] + (isSide ? side * 2 : side * 9), chest[1]];
		let [dx, dy] = handOf(moment, side);
		let to: Point = [from[0] + dx * 1.1, from[1] + dy * 1.1];
		let elbow: Point = [(from[0] + to[0]) / 2 + side * 3, (from[1] + to[1]) / 2 + 1];
		figure.draw(limb(curve([from, elbow, to]), 2, 3.4, "abc"));
		figure.mark(
			limb(
				curve([
					[to[0] - 2, to[1] + 1],
					[to[0], to[1] - 1.6],
					[to[0] + 2, to[1] + 0.6],
				]),
				0.5,
				0.5,
				"w",
			),
		);
	};
	if (isSide) arm(-1);
	if (view === "up") for (let side of [-1, 1]) arm(side);
	figure.draw(ball(chest[0], chest[1] + 0.6, isSide ? 7.6 : 10.4, 5, "abc"));
	figure.mark(
		limb(
			curve([
				[chest[0] - 6, chest[1]],
				[chest[0], chest[1] + 2.6],
				[chest[0] + 6, chest[1]],
			]),
			0.7,
			0.4,
			"w",
		),
	);

	let head: Point = [chest[0] + (isSide ? 3 : 0), chest[1] - 9];
	if (isWild && moment.view !== "up") drawHollow(figure, chest, 4.4, moment);
	figure.head([head[0], head[1] + 5], () => {
		if (isWild) drawHorns(figure, [head[0], head[1] - 2], 5, moment.view);
		let [hx, hy] = head;
		let sway = (frame % 2 === 0 ? 1.6 : -1.6) + step;
		let back = isSide ? -9 - Math.max(0, thrust) * 3 : 0;
		for (let index of [-1, 1, 0]) {
			figure.draw(
				limb(
					curve([
						[hx + index * 3, hy - 2],
						[hx + index * 5 + back * 0.5, hy - 7 + Math.abs(index) * 2],
						[hx + index * 7 + back + sway, hy - 9 + Math.abs(index) * 4],
					]),
					2.8,
					0.4,
					"abc",
				),
			);
		}
		figure.draw(ball(hx, hy, 5.8, 5.2, "abc"));
		if (view === "up") return;
		figure.mark(ball(hx + (isSide ? 1.6 : 0), hy + 0.6, 4, 2.8, "e"));
		drawEyes(figure, [hx + (isSide ? 1.6 : 0), hy - 0.6], moment, ["xx", "xx"], 0.8);
	});
	if (view === "down") for (let side of [-1, 1]) arm(side);
	if (isSide) arm(1);
	figure.mark(leafAt([x, 38], spin + 0.1, 11), leafAt([x, 27], spin + 0.3, 15));
	return figure;
}

/** The being of air a spell calls. */
export const airElemental: CreatureDrawing = {
	width: 48,
	height: 50,
	feet: [24, 46],
	shadow: 0.9,
	rest: null,
	draw: (moment) => drawGale(moment),
	palettes: coatsOf({
		w: "#ffffff",
		a: "#e0fff0",
		b: "#98e8c4",
		c: "#4ca890",
		e: "#1c4a44",
		x: "#e8ffb0",
		l: "#70b048",
		L: "#b8d858",
	}),
};
