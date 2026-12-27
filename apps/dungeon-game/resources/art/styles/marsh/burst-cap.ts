/**
 * The Burstcap: a squat mushroom with a cap much wider than its body, two feet and a cross little face. Its cap
 * swells as it is about to burst, and lies torn on the floor once it has.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Moment } from "../../creatures/creature";
import type { Point } from "../../creatures/figure";
import type { StyleCreature } from "../look";

import { coatsOf } from "../../creatures/creature";
import { ball, choose, Figure, flat, limb } from "../../creatures/figure";
import { drawEyes } from "../../creatures/human";

/** Where the spots of its cap are, as shares of its width and its height, with their size. */
const SPOTS = [
	[-0.55, -0.32, 2.2],
	[0.05, -0.66, 2.6],
	[0.58, -0.36, 1.9],
	[-0.12, -0.16, 1.5],
] as const;

/** Its cap by the middle of its rim, as wide and as tall as its measures, tilted by some pixels. */
function drawCap(figure: Figure, [x, y]: Point, wide: number, tall: number, tilt: number): void {
	figure.draw((column, row) => {
		let across = (column - x) / wide;
		let rim = y + across * tilt;
		if (row > rim + 1.6 * (1 - across * across)) return null;
		return ball(x, rim, wide, tall, "abc")(column, row) ?? null;
	});
	figure.mark(
		...SPOTS.map(([across, up, size]) =>
			ball(x + across * wide, y + across * tilt + up * tall, size * (tall / 11), size * 0.8, "gG"),
		),
	);
}

/** What is left of it: the cap torn open like a flower, with its spores still smoking in the middle. */
function drawTorn(figure: Figure): Figure {
	for (let [across, up] of [
		[-14, -2],
		[-8, -7],
		[3, -8],
		[12, -5],
		[15, 1],
	] as const)
		figure.draw(
			flat(
				[
					[22 + across * 0.3 - 4, 32],
					[22 + across, 31 + up],
					[22 + across * 0.3 + 4, 32],
				],
				across < 0 ? "a" : "b",
			),
		);
	figure.draw(ball(22, 32, 10, 3.4, "bc"));
	figure.mark(ball(22, 31.4, 6.4, 1.8, "f"), ball(20, 31, 2, 0.8, "g"));
	return figure;
}

/** Draws it in a moment: it waddles, squats as its cap fills, and throws itself up as it opens. */
function drawMushroom(moment: Moment): Figure {
	let { frame, isHurt, isTired, pose, sink, step, thrust, view } = moment;
	let figure = new Figure(44, 38);
	if (pose === "fall" && frame === 1) return drawTorn(figure);
	let isSide = view === "side";
	let swell = Math.max(0, -thrust) * (isHurt ? 0 : 1);
	let open = Math.max(0, thrust);
	let lean = isSide ? choose(1 + open * 2, [isHurt, -2]) : 0;
	let x = 22 + lean;
	let rim = 21 + sink - open * 3 + (isTired ? 2 : 0);
	for (let side of [-1, 1]) {
		let lifted = Math.max(0, step * side) * 1.6;
		let across = isSide ? side * 2 + step * side * 3.4 : side * 4.2;
		figure.draw(ball(22 + across + (isSide ? 1 : 0), 33 - lifted, 3.4, 2.2, "ef"));
	}
	figure.draw(ball(x, rim + 5.6, 7.4, 6.4, view === "up" ? "def" : "de"));
	for (let side of isSide ? [-0.6] : [-1, 1])
		figure.draw(
			limb(
				[
					[x + side * 6.4, rim + 5],
					[x + side * 9, rim + 7 - swell * 3 - open * 5],
				],
				1.4,
				1.5,
				"de",
			),
		);
	figure.head([x, rim + 4], () => {
		if (view !== "up") {
			let front = isSide ? 3.4 : 0;
			drawEyes(figure, [x + front, rim + 5], moment, ["oo", "xo"], isSide ? 1 : 2);
			let wide = open > 0 ? 2.4 : 1.6;
			figure.mark(ball(x + front, rim + 9, wide, open > 0 ? 1.8 : 0.7, "o"));
		}
		let tilt = choose(step * 1.4, [isTired, 3], [isHurt, -3]);
		drawCap(figure, [x, rim + 1.4], 14 + swell * 2.6 + open * 2, 12 + swell * 5 - open * 4, tilt);
	});
	return figure;
}

/** The Burstcap. */
export const BURST_CAP: StyleCreature = {
	head: 26,
	drawing: {
		width: 44,
		height: 38,
		feet: [22, 34],
		shadow: 0.9,
		rest: null,
		draw: drawMushroom,
		palettes: coatsOf({
			a: "#ff9cc8",
			b: "#d84c98",
			c: "#842c70",
			d: "#fff0d8",
			e: "#d8b898",
			f: "#8c6878",
			g: "#f8ffb0",
			G: "#b8d860",
			x: "#fff8a0",
		}),
	},
};
