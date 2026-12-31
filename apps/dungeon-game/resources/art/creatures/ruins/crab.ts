/**
 * The crab of the flooded ruins. Part of the creatures of the ruins.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { CreatureDrawing, Moment } from "../creature";
import type { Point } from "../figure";

import { coatsOf } from "../creature";
import { Figure, ball, choose, limb, pixels, reach } from "../figure";

/** The crab: a wide shell, eyes on stalks and one claw larger than the other. */
function drawCrab(moment: Moment): Figure {
	let { isHurt, sink, step, thrust, view } = moment;
	let figure = new Figure(56, 40);
	let isSide = view === "side";
	let isUp = view === "up";
	let x = 28 + (isSide ? -3 + thrust * 2 : 0);
	let y = 22 + sink;
	let wide = isSide ? 10 : 12;
	for (let side of [-1, 1]) {
		for (let leg of [0, 1, 2]) {
			let lifted = Math.max(0, (leg % 2 === 0 ? step : -step) * side) * 2;
			let foot: Point = [x + side * (wide + 5 - leg * 3), 27 + leg * 2.6 - lifted];
			figure.draw(
				limb(
					[[x + side * (wide - 4), y + 2], [x + side * (wide + 3 - leg * 2), y + leg], foot],
					1.4,
					0.8,
					"bc",
				),
			);
		}
	}
	let claw = (at: Point, size: number, angle: number, isOpen: boolean): void => {
		let spread = isOpen ? 34 : 12;
		figure.draw(
			ball(at[0], at[1], size, size * 0.9, "abc"),
			limb([at, reach(at, angle - spread, size * 2)], size * 0.75, 0.7, "ab"),
			limb([at, reach(at, angle + spread, size * 1.8)], size * 0.6, 0.6, "bc"),
		);
		figure.mark(
			limb(
				[reach(at, angle, size * 0.8), reach(at, angle, size * 1.6)],
				0.6,
				isOpen ? 0.9 : 0.5,
				"o",
			),
		);
	};
	let arm = (from: Point, to: Point): void => {
		figure.draw(
			limb([from, [(from[0] + to[0]) / 2, Math.max(from[1], to[1])], to], 1.8, 1.8, "bc"),
		);
	};
	let gather = Math.max(0, -thrust);
	let strike = Math.max(0, thrust);
	let isOpen = gather > 0;
	let claws = (): void => {
		if (isSide) {
			let small: Point = [x + 11, y - 1];
			let large: Point = [x + 11 - gather * 6 + strike * 6, y + 3 - gather * 13 + strike * 1];
			arm([x + 6, y], small);
			claw(small, 3, 60, isOpen);
			arm([x + 6, y + 3], large);
			claw(large, 4.6, 70 - gather * 60 + strike * 20, isOpen);
			return;
		}
		let turn = isUp ? 1 : -1;
		let large: Point = [
			x + turn * (15 - gather * 1 - strike * 9),
			isUp ? y - 7 - gather * 4 - strike * 5 : y - 3 - gather * 11 + strike * 11,
		];
		let small: Point = [x - turn * 14, isUp ? y - 6 : y - 2 - gather * 8];
		arm([x - turn * 9, y], small);
		claw(small, 3, -turn * (isUp ? 10 : 20 - gather * 10), isOpen);
		arm([x + turn * 9, y], large);
		let angle = choose(turn * -(12 - gather * 8), [isUp, -turn * 10 * strike], [strike > 0, 180]);
		claw(large, 4.8, angle, isOpen);
	};
	if (isUp) claws();
	for (let side of [-1, 1]) {
		let at: Point = [x + side * 3.4 + (isSide ? 5 : 0), y - 10 + (isHurt ? 3 : 0)];
		figure.draw(limb([[at[0], y - 3], at], 0.9, 0.9, "b"));
		figure.draw(ball(at[0], at[1], 2, 2.2, "w"));
		if (!isUp)
			figure.mark(
				pixels(
					isHurt ? ["ooo"] : ["o", "o"],
					Math.round(at[0] - choose(0.5, [isHurt, 1.5], [isSide, -0.5])),
					Math.round(at[1] - 0.6),
				),
			);
	}
	figure.draw(
		ball(x, y, wide, 7, "abc"),
		ball(x + (isSide ? 1 : 0), y + 4, wide * 0.75, 3, isUp ? "c" : "d"),
	);
	figure.mark(
		pixels(["dd", "d."], x - 6, y - 4),
		pixels(["dd"], x + 3, y - 5),
		pixels(["d"], x + 6, y - 2),
		pixels(["dd", ".d"], x - 1, y - 3),
	);
	if (!isUp)
		figure.mark(
			pixels(
				thrust === 0 ? ["o....o", ".oooo."] : [".oooo.", ".orro."],
				x - 3 + (isSide ? 4 : 0),
				y + 3,
			),
		);
	if (!isUp) claws();
	return figure;
}

/** The crab of the flooded ruins. */
export const crab: CreatureDrawing = {
	width: 56,
	height: 40,
	feet: [28, 33],
	shadow: 1.6,
	rest: "back",
	draw: drawCrab,
	palettes: coatsOf({
		a: "#ff9870",
		b: "#d84c38",
		c: "#882434",
		d: "#ffd8a8",
		e: "#d89868",
		f: "#985848",
		r: "#701828",
	}),
};
