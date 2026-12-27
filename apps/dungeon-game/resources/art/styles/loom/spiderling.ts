/**
 * The Spiderling: a pale round belly with a red mark, a small dark head all eyes, and legs too short for it. A
 * thread gives it away while it waits.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Moment } from "../../creatures/creature";
import type { Point } from "../../creatures/figure";
import type { StyleCreature } from "../look";

import { coatsOf } from "../../creatures/creature";
import { ball, choose, Figure, limb, pixels } from "../../creatures/figure";

/** Its legs on both sides of its middle, by how far forward each one starts, bent at a high knee. */
function drawLegs(figure: Figure, [x, y]: Point, moment: Moment): void {
	let { isHurt, step, thrust, view } = moment;
	let isSide = view === "side";
	let spread = Math.max(0, -thrust) * 2 + Math.max(0, thrust) * 2.4;
	for (let [index, along] of [-1.4, 0, 1.4].entries())
		for (let side of [-1, 1]) {
			let lift = (index % 2 === 0 ? step : -step) * side > 0 ? 1.6 : 0;
			let curled = isHurt ? 2 : 0;
			let root: Point = isSide ? [x + along * 2.2, y] : [x + side * 3, y + along];
			let far = 6.4 + spread - Math.abs(along) * 0.4 - curled;
			let knee: Point = isSide
				? [root[0] + along * 2.6 + side * 0.8, y - 4.4 - spread * 0.4]
				: [x + side * (far * 0.75), y - 4 + along * 1.4 - spread * 0.4];
			let foot: Point = isSide
				? [root[0] + along * 4.6 + side * 1.6, y + 4.4 - lift]
				: [x + side * (far + 1.8), y + 3.6 + along * 1.5 - lift];
			figure.draw(limb([root, knee, foot], 0.9, 0.7, "ef"));
		}
}

/** Draws it in a moment: it rears its belly to signal, and jumps with its legs open. */
function drawSpiderling(moment: Moment): Figure {
	let { frame, isHurt, isTired, sink, thrust, view } = moment;
	let figure = new Figure(34, 26);
	let isSide = view === "side";
	let gather = Math.max(0, -thrust);
	let leap = Math.max(0, thrust);
	let middle: Point = [
		17 + (isSide ? leap * 2 - (isHurt ? 2 : 0) : 0),
		17 + sink * 0.7 - leap * 2.4 + (isTired ? 0.6 : 0),
	];
	let [x, y] = middle;
	drawLegs(figure, middle, moment);
	let swell = frame % 2 === 0 ? 0 : 0.3;
	let belly: Point = choose<Point>(
		[x, y - 4.4 - gather * 2.4],
		[isSide, [x - 4 + gather, y - 2.6 - gather * 3.4]],
		[view === "up", [x, y - 2 - gather * 2]],
	);
	let drawBelly = () => {
		figure.draw(ball(belly[0], belly[1], 5.4 + swell, 4.8 + swell, "abc"));
		let mark = ["x.x", ".x.", "x.x"];
		figure.mark(pixels(mark, Math.round(belly[0] - 1.5), Math.round(belly[1] - 2)));
	};
	if (view !== "up") drawBelly();
	figure.head([x, y], () => {
		let head: Point = [x + (isSide ? 3.6 : 0), y + choose(1.4, [view === "up", -4.6 - gather])];
		figure.draw(ball(head[0], head[1], 4.3, 3.6, "def"));
		if (view === "up") return;
		let eyes = isHurt ? ["w.w"] : ["x.x", "w.w"];
		figure.mark(pixels(eyes, Math.round(head[0] - (isSide ? 0.4 : 1.5)), Math.round(head[1] - 1)));
		if (leap > 0 || gather > 0)
			for (let side of [-1, 1])
				figure.mark(
					limb(
						[
							[head[0] + side * 1.2 + (isSide ? 1.6 : 0), head[1] + 2],
							[head[0] + side * 0.8 + (isSide ? 2 : 0), head[1] + 4],
						],
						0.6,
						0.4,
						"w",
					),
				);
	});
	if (view === "up") drawBelly();
	return figure;
}

/** The Spiderling. */
export const SPIDERLING: StyleCreature = {
	head: 15,
	hint: "loom/thread",
	drawing: {
		width: 34,
		height: 26,
		feet: [17, 22],
		shadow: 0.7,
		rest: "back",
		draw: drawSpiderling,
		palettes: coatsOf({
			a: "#fff8f0",
			b: "#ccc0c8",
			c: "#7c7088",
			d: "#7c6888",
			e: "#54445c",
			f: "#342840",
			x: "#f03850",
		}),
	},
};
