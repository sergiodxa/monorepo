/**
 * The salamander of the forge. Part of the creatures of the forge.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { CreatureDrawing, Moment } from "../creature";
import type { Point } from "../figure";

import { coatsOf } from "../creature";
import { Figure, ball, curve, limb, pixels } from "../figure";
import { drawEyes } from "../human";

import { drawFlame } from "./draw-flame";
import { FIRE } from "./fire";

/** The salamander: a low, long body with fire along its back and at the end of its tail. */
function drawSalamander(moment: Moment): Figure {
	let { frame, isHurt, sink, step, thrust, view } = moment;
	let figure = new Figure(52, 38);
	let gather = Math.max(0, -thrust);
	let strike = Math.max(0, thrust);
	let flicker = frame % 2 === 0 ? 1 : -1;
	let leg = (from: Point, to: Point, tones: string): void => {
		figure.draw(limb([from, [(from[0] + to[0]) / 2 + 1, from[1] + 1], to], 2, 1.4, tones));
		figure.draw(ball(to[0] + 0.5, to[1], 2.4, 1.3, "bc"));
	};
	if (view === "side") {
		let head: Point = [37 - gather * 5 + strike * 4 - (isHurt ? 3 : 0), 22 + sink - gather * 4];
		leg([17, 26], [14 + step * 3, 31], "cc");
		leg([30, 26], [33 - step * 3, 31], "cc");
		drawFlame(figure, [5, 19 + sink - gather * 3], 3 + gather, flicker * 1.5);
		for (let [index, x] of [15, 21, 27].entries()) {
			drawFlame(
				figure,
				[x, 20 + sink - gather],
				2.2 + gather * 1.2,
				(index % 2 === 0 ? 1 : -1) * flicker - 2,
			);
		}
		figure.draw(
			limb(
				curve([
					[5, 20 + sink],
					[10, 26 + sink],
					[18, 25 + sink],
					[28, 24 + sink - gather * 2],
					head,
				]),
				1.6,
				5,
				"abc",
			),
			ball(20, 25 + sink, 7, 4.2, "abc"),
		);
		figure.mark(
			limb(
				[
					[14, 28 + sink],
					[28, 28 + sink - gather],
				],
				1,
				1.3,
				"d",
			),
		);
		figure.mark(pixels(["f.", "ff"], 17, 23), pixels(["f"], 24, 23));
		leg([20, 27], [22 - step * 3, 32], "abc");
		leg([31, 26 - gather], [36 + step * 3 + strike * 3, 32 - strike], "abc");
		figure.head([head[0] - 4, head[1] + 3], () => {
			let jaw = strike * 4 + gather * 1;
			if (jaw > 0) {
				figure.draw(
					limb(
						[
							[head[0], head[1] + 3],
							[head[0] + 6, head[1] + 3 + jaw],
						],
						2,
						1.2,
						"d",
					),
				);
				figure.mark(ball(head[0] + 6, head[1] + 3, 2, 1 + jaw * 0.35, strike > 0 ? "y" : "r"));
			}
			figure.draw(
				ball(head[0], head[1], 6, 5, "abc"),
				limb(
					[
						[head[0] + 3, head[1] + 1],
						[head[0] + 8, head[1] + 1],
					],
					3,
					2.4,
					"ab",
				),
			);
			figure.mark(pixels(["o"], head[0] + 9, Math.round(head[1])));
			drawEyes(figure, [head[0], head[1] - 3], moment, ["ooo", "oxo", "oxo"], 1);
		});
		return figure;
	}
	let isUp = view === "up";
	let x = 26;
	let sway = step * 2;
	let headY = isUp ? 11 + sink + gather * 3 - strike * 3 : 25 + sink - gather * 5 + strike * 3;
	let tailY = isUp ? 31 : 13;
	for (let side of [-1, 1]) {
		for (let isFront of [true, false]) {
			let y = isFront === isUp ? 15 : 24;
			let stride = side * step * (isFront ? 1 : -1) * 1.5;
			figure.draw(
				limb(
					[
						[x, y],
						[x + side * 9, y],
						[x + side * 11, y + 5 + stride],
					],
					2,
					1.5,
					"abc",
				),
			);
			figure.draw(ball(x + side * 11, y + 5.6 + stride, 2.5, 1.5, "bc"));
		}
	}
	let body = (): void => {
		let spine = curve([
			[x - 14 + sway, tailY],
			[x - 7, isUp ? 30 : 11],
			[x, isUp ? 25 : 14],
			[x, 19],
			[x, headY],
		]);
		figure.draw(limb(spine, 1.8, 5.4, "abc"), ball(x, 19 + sink, 6, 6.6, "abc"));
	};
	if (!isUp) drawFlame(figure, [x - 14 + sway, tailY - 1], 3.4 + gather, flicker * 1.5);
	body();
	let flames = [14, 19, 24].filter((y) => (isUp ? y > headY + 3 : y < headY - 4));
	for (let y of flames) drawFlame(figure, [x, y + sink], 2.2 + gather, flicker);
	if (isUp) drawFlame(figure, [x - 14 + sway, tailY - 1], 3.4 + gather, flicker * 1.5);
	figure.head([x, headY + (isUp ? 5 : -3)], () => {
		figure.draw(ball(x, headY, 7.8, 5.6, "abc"), ball(x, headY + (isUp ? -3 : 3), 5.4, 3.4, "abc"));
		if (isUp) {
			figure.mark(pixels(["f..f", ".ff."], x - 2, Math.round(headY - 1)));
			return;
		}
		if (strike > 0)
			figure.mark(
				ball(x, headY + 4, 3.4, 2.6, "o"),
				ball(x, headY + 4, 2.6, 1.9, "y"),
				ball(x, headY + 4, 1.2, 1, "w"),
			);
		else
			figure.mark(
				pixels(
					gather > 0 ? ["oooooo", "ryyyyr"] : ["o....o", ".oooo."],
					x - 3,
					Math.round(headY + 3),
				),
			);
		drawEyes(figure, [x, headY - 3], moment, ["ooo", "oxo", "oxo"], 2);
	});
	return figure;
}

/** The salamander of the forge. */
export const salamander: CreatureDrawing = {
	width: 52,
	height: 38,
	feet: [26, 33],
	shadow: 1.4,
	rest: "back",
	draw: drawSalamander,
	palettes: coatsOf(
		{
			...FIRE,
			a: "#e87050",
			b: "#a83038",
			c: "#601c34",
			d: "#ffc888",
			e: "#d88850",
			f: "#501830",
			x: "#fff070",
		},
		{
			rare: { w: "#ffffff", y: "#ffa8f0", r: "#e058c8", f: "#2c7088" },
			"rare-strong": { w: "#ffffff", y: "#ffc0ff", r: "#e070e0", f: "#583088" },
		},
	),
};
