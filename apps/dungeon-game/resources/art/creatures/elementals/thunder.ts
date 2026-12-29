/**
 * The being of thunder: a lean body of lightning that never keeps the same shape for two frames, with a
 * head like a star and a tail that touches the floor where legs would be.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { CreatureDrawing, Moment } from "../creature";
import type { Point } from "../figure";

import { jagged } from "../../spells/effect";
import { coatsOf } from "../creature";
import { ball, Figure, flat, limb, pixels } from "../figure";
import { drawEyes } from "../human";

import { handOf } from "./gesture";
import { drawHollow, drawHorns } from "./wild";

/** Draws a jagged line with its light around it and its heart inside. */
function drawBolt(figure: Figure, joints: ReadonlyArray<Point>, wide: number): void {
	figure.draw(limb(joints, wide * 1.7, wide, "v"));
	figure.mark(limb(joints, wide, wide * 0.55, "y"), limb(joints, wide * 0.45, 0.3, "w"));
}

/** Draws the being of thunder in a moment, with the horns and the hollow of a wild one when nobody called it. */
export function drawBolts(moment: Moment, isWild = false): Figure {
	let { frame, isHurt, isTired, pose, sink, step, thrust, view } = moment;
	let figure = new Figure(46, 50);
	let [x, floor] = [23, 46];
	if (pose === "fall" && frame === 1) {
		drawBolt(figure, jagged([x - 9, floor - 1], [x + 9, floor - 1], 4, 5, 3), 1.1);
		figure.mark(pixels(["w"], x - 5, floor - 9), pixels(["y"], x + 7, floor - 11));
		return figure;
	}
	let isSide = view === "side";
	let shake = frame + (pose === "walk" ? 4 : 0) + (thrust === 0 ? 0 : 9);
	let speed = isSide ? -Math.abs(step) * 4 - Math.max(0, thrust) * 6 : 0;
	let lean = isSide ? 1 + thrust * 4 - (isHurt ? 3 : 0) : 0;
	let chest: Point = [x + lean, 26 + sink + (isTired ? 2 : 0)];

	for (let side of isSide ? [0] : [-1, 1]) {
		let toe: Point = [x + side * 4 + speed + step * side, floor - (side * step > 0 ? 3 : 1)];
		drawBolt(figure, jagged([chest[0] + side * 2, chest[1] + 5], toe, 3, 4, shake + side), 1.9);
	}
	let arm = (side: number): void => {
		let from: Point = [chest[0] + (isSide ? side : side * 6), chest[1] - 4];
		let [dx, dy] = handOf(moment, side);
		let to: Point = [from[0] + dx * 1.15, from[1] + dy * 1.15];
		drawBolt(figure, jagged(from, to, 2, 3.4, shake + side * 2), 1.7);
		let long = thrust === 0 ? 2.6 : 4;
		figure.draw(
			flat(
				[
					[to[0], to[1] - long],
					[to[0] + long, to[1]],
					[to[0], to[1] + long],
					[to[0] - long, to[1]],
				],
				"y",
			),
		);
		figure.mark(ball(to[0], to[1], 1.4, 1.4, "w"));
	};
	if (isSide) arm(-1);
	if (view === "up") for (let side of [-1, 1]) arm(side);
	let wide = isSide ? 4.6 : 7;
	figure.draw(
		flat(
			[
				[chest[0] - wide, chest[1] - 7],
				[chest[0], chest[1] - 5],
				[chest[0] + wide, chest[1] - 7],
				[chest[0] + 2.6, chest[1] + 1],
				[chest[0] + 3.6, chest[1] + 2],
				[chest[0], chest[1] + 9],
				[chest[0] - 3, chest[1] + 1],
			],
			"v",
		),
	);
	figure.mark(
		flat(
			[
				[chest[0] - wide * 0.6, chest[1] - 5],
				[chest[0] + wide * 0.6, chest[1] - 5],
				[chest[0], chest[1] + 6],
			],
			"y",
		),
		ball(chest[0], chest[1] - 2.4, 1.8, 2, "w"),
	);

	let head: Point = [chest[0] + (isSide ? 2.4 : 0), chest[1] - 12];
	if (isWild && moment.view !== "up") drawHollow(figure, chest, 3, moment);
	figure.head([head[0], head[1] + 5], () => {
		if (isWild) drawHorns(figure, [head[0], head[1] - 2], 4.6, moment.view);
		let [hx, hy] = head;
		for (let index of [-2, -1, 1, 2, 0]) {
			let sway = (frame % 2 === 0 ? 1 : -1) * (index % 2 === 0 ? 1.4 : -1.2);
			let tip: Point = [
				hx + index * 4.2 + sway + speed * 0.7 - (isSide ? 2 : 0),
				hy - (isTired ? 7 : 12) + Math.abs(index) * 2.6,
			];
			figure.draw(limb([[hx + index * 1.8, hy - 2], tip], 2, 0.3, index % 2 === 0 ? "y" : "v"));
		}
		figure.draw(ball(hx, hy, 5.6, 5, "yyY"));
		if (view === "up") {
			figure.mark(ball(hx, hy - 1, 2.6, 2, "w"));
			return;
		}
		figure.mark(ball(hx + (isSide ? 1.4 : 0), hy + 0.4, 3.6, 2.8, "w"));
		drawEyes(figure, [hx + (isSide ? 1.4 : 0), hy - 1], moment, ["o..", "ooo"], 0.6);
	});
	if (view === "down") for (let side of [-1, 1]) arm(side);
	if (isSide) arm(1);
	return figure;
}

/** The being of thunder a spell calls. */
export const thunderElemental: CreatureDrawing = {
	width: 46,
	height: 50,
	feet: [23, 46],
	shadow: 0.7,
	rest: null,
	draw: (moment) => drawBolts(moment),
	palettes: coatsOf({ w: "#ffffff", y: "#fff078", Y: "#f0b838", v: "#8c68e8" }),
};
