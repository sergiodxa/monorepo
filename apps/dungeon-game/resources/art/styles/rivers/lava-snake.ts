/**
 * The Lava Snake: a crust of black scales over a body of fire, with a frill it opens before it bites. It keeps
 * most of itself along the ground, even when it raises its head.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Moment } from "../../creatures/creature";
import type { Point } from "../../creatures/figure";
import type { StyleCreature } from "../look";

import { coatsOf } from "../../creatures/creature";
import { ball, choose, curve, Figure, flat, limb } from "../../creatures/figure";

/** The scales along its back: a crust with the fire showing between them. */
function drawBody(figure: Figure, places: ReadonlyArray<Point>, from: number, to: number): void {
	let line = curve(places);
	figure.draw(limb(line, from, to, "abc"));
	for (let [index, [x, y]] of line.entries()) {
		if (index % 3 !== 1 || index > line.length - 3) continue;
		let size = from + ((to - from) * index) / line.length;
		figure.mark(
			limb(
				[
					[x - size * 0.2, y - size * 0.7],
					[x + size * 0.3, y + size * 0.6],
				],
				0.8,
				0.5,
				"r",
			),
		);
	}
}

/** One side of its frill, spread by a share: ribs of fire with skin between them. */
function drawFrill(figure: Figure, [x, y]: Point, side: number, open: number): void {
	let wide = 6 + open * 6;
	figure.draw(
		flat(
			[
				[x, y - 4],
				[x + side * wide, y - 6 - open * 4],
				[x + side * (wide - 1.6), y - 1.5],
				[x + side * (wide + 1), y + 1],
				[x + side * (wide - 2.6), y + 4],
				[x + side * (wide - 2), y + 7 + open],
				[x, y + 6],
			],
			"e",
		),
	);
	for (let [up, share] of [
		[-5 - open * 4, 0.9],
		[0.6, 0.95],
		[6 + open, 0.7],
	] as const)
		figure.mark(
			limb(
				[
					[x, y],
					[x + side * wide * share, y + up],
				],
				0.6,
				0.5,
				"d",
			),
		);
}

/** Its head: flat and wide, with two horns that go back, and a mouth full of light. */
function drawHead(figure: Figure, [x, y]: Point, moment: Moment): void {
	let { isHurt, isTired, thrust, view } = moment;
	let open = Math.max(0, thrust);
	let gather = Math.max(0, -thrust);
	let spread = choose(0.15, [isTired, 0], [thrust !== 0, Math.max(gather, open * 0.7)]);
	if (view === "side") {
		drawFrill(figure, [x - 4, y], -1, spread);
		let jaw = open * 5 + gather * 1.4;
		if (jaw > 0) {
			figure.draw(
				limb(
					[
						[x - 1, y + 2.6],
						[x + 7, y + 2.6 + jaw],
					],
					2.2,
					1.2,
					"de",
				),
			);
			figure.mark(
				ball(x + 4, y + 2 + jaw * 0.3, 3.2, 1 + jaw * 0.3, "r"),
				ball(x + 3, y + 2 + jaw * 0.3, 2, 0.6 + jaw * 0.2, "y"),
			);
		}
		figure.draw(
			flat(
				[
					[x - 3, y - 3],
					[x - 11, y - 8],
					[x + 1, y - 5],
				],
				"d",
			),
		);
		figure.draw(
			ball(x, y, 5.6, 4.6, "abc"),
			limb(
				[
					[x + 2, y + 0.6],
					[x + 9, y + 1.2],
				],
				3.4,
				2.4,
				"abc",
			),
		);
		if (jaw > 0)
			figure.mark(
				limb(
					[
						[x + 9, y + 3],
						[x + 9, y + 5.6],
					],
					0.7,
					0.3,
					"w",
				),
			);
		if (isHurt)
			figure.mark(
				limb(
					[
						[x + 1, y - 1.4],
						[x + 4, y - 0.4],
					],
					0.6,
					0.6,
					"o",
				),
			);
		else if (isTired)
			figure.mark(
				limb(
					[
						[x + 1, y - 0.8],
						[x + 4, y - 0.8],
					],
					0.6,
					0.6,
					"o",
				),
			);
		else figure.mark(ball(x + 2.4, y - 1, 1.6, 1.3, "x"), ball(x + 2.8, y - 1, 0.5, 1.2, "o"));
		return;
	}
	for (let side of [-1, 1]) drawFrill(figure, [x + side * 3, y], side, spread);
	for (let side of [-1, 1])
		figure.draw(
			flat(
				[
					[x + side * 2, y - 3],
					[x + side * 7, y - 11],
					[x + side * 5.6, y - 1],
				],
				"d",
			),
		);
	figure.draw(ball(x, y - 0.6, 7, 4.8, "abc"));
	if (view === "up") {
		figure.mark(
			limb(
				[
					[x, y - 4],
					[x, y + 3],
				],
				0.8,
				0.8,
				"r",
			),
		);
		return;
	}
	let mouth = open * 3 + gather;
	figure.draw(ball(x, y + 3.4, 5, 3.4 + open, "bc"));
	if (mouth > 0) {
		figure.mark(
			ball(x, y + 4, 3.6, 1 + mouth * 0.8, "r"),
			ball(x, y + 4.2, 2.2, 0.6 + mouth * 0.5, "y"),
		);
		for (let side of [-1, 1])
			figure.mark(
				limb(
					[
						[x + side * 2.6, y + 3],
						[x + side * 2.4, y + 5.4],
					],
					0.7,
					0.3,
					"w",
				),
			);
	} else
		figure.mark(
			limb(
				[
					[x - 3.4, y + 4],
					[x, y + 4.8],
					[x + 3.4, y + 4],
				],
				0.6,
				0.6,
				"o",
			),
		);
	for (let side of [-1, 1]) {
		if (isHurt || isTired)
			figure.mark(
				limb(
					[
						[x + side * 2, y - 0.8],
						[x + side * 5, y - 1.2],
					],
					0.6,
					0.6,
					"o",
				),
			);
		else
			figure.mark(
				ball(x + side * 3.6, y - 1.2, 1.8, 1.4, "x"),
				ball(x + side * 3.4, y - 1.2, 0.5, 1.3, "o"),
			);
	}
}

/** Draws it in a moment: it slides in curves, draws its head back over them, and stretches out whole. */
function drawSnake(moment: Moment): Figure {
	let { frame, isHurt, isTired, pose, sink, step, thrust, view } = moment;
	let figure = new Figure(64, 48);
	let gather = Math.max(0, -thrust);
	let strike = Math.max(0, thrust);
	let isDown = pose === "fall" && frame === 1;
	let sway = step * 2 + (pose === "idle" ? frame : 0);
	if (view === "side") {
		let low = isTired || isDown;
		let head: Point = [
			choose(47, [low, 52], [isHurt, 41]) - gather * 11 + strike * 7,
			choose(19 + sink, [low, 37], [isHurt, 17]) - gather * 3 + strike * 9,
		];
		let flatness = 1 - strike * 0.6;
		let wave = (x: number, y: number, side: number): Point => [
			x + sway * side * 0.4,
			37 - (37 - y) * flatness + sway * side * 0.4,
		];
		drawBody(
			figure,
			[
				[4, 37 - sway * 0.6],
				wave(11, 33, 1),
				wave(19, 39, -1),
				wave(27, 31, 1),
				wave(35 + strike * 3, 38, -1),
				[choose(43, [low, 44]) - gather * 3, choose(31, [low, 36]) - strike * 2],
				head,
			],
			1.4,
			4.4,
		);
		figure.mark(
			limb(
				[
					[choose(44, [low, 40]) - gather * 3 + strike * 2, 33],
					[head[0] - 1, head[1] + 5],
				],
				1,
				1,
				low ? "b" : "d",
			),
		);
		figure.head([head[0] - 3, head[1] + 4], () => drawHead(figure, head, moment));
		return figure;
	}
	let isUp = view === "up";
	let low = isTired || isDown;
	let head: Point = [
		32 + sway + (isDown ? 11 : 0),
		(isUp ? choose(17, [low, 23]) : choose(22, [low, 34])) +
			sink * 0.5 -
			gather * 4 +
			strike * (isUp ? -6 : 9),
	];
	let coils = (): void =>
		drawBody(
			figure,
			isUp
				? [[44, 41], [32, 43 + sway * 0.3], [16, 39], [20, 31], [34, 34], [46, 30], [38, 25], head]
				: [
						[54, 27],
						[46, 23],
						[32, 25],
						[14, 29 + sway * 0.3],
						[18, 37],
						[34, 38],
						[44, 34],
						[36, 29],
						head,
					],
			1.6,
			4.6,
		);
	coils();
	figure.head([head[0], head[1] + 5], () => drawHead(figure, head, moment));
	return figure;
}

/** The Lava Snake. */
export const LAVA_SNAKE: StyleCreature = {
	head: 30,
	hint: "rivers/ripple",
	drawing: {
		width: 64,
		height: 48,
		feet: [32, 40],
		shadow: 1.5,
		rest: null,
		draw: drawSnake,
		palettes: coatsOf({
			a: "#80687c",
			b: "#4c3c50",
			c: "#2c2234",
			d: "#ffd070",
			e: "#e85c2c",
			f: "#8c2c28",
			w: "#fff8e0",
			y: "#fff0a0",
			r: "#ff7c30",
			x: "#fff080",
		}),
	},
};
