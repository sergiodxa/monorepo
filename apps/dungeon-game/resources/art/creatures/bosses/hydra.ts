/**
 * The boss of the flooded ruins. Part of the guards of the stairs.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { CreatureDrawing, Moment } from "../creature";
import type { Point, Shape } from "../figure";

import { coatsOf } from "../creature";
import { Figure, ball, choose, curve, flat, limb, pixels } from "../figure";
import { drawEyes } from "../human";

/** The places of the Hydra's heads around its body, from the ones behind to the ones before. */
const NECKS: ReadonlyArray<ReadonlyArray<Point>> = [
	[
		[0, -44],
		[-23, -31],
		[23, -31],
	],
	[
		[-10, -46],
		[14, -45],
		[-27, -29],
		[27, -28],
	],
	[
		[0, -50],
		[-20, -43],
		[20, -42],
		[-31, -25],
		[31, -24],
	],
];

/** One head of the Hydra at the end of its neck. */
function drawSerpent(
	figure: Figure,
	[x, y]: Point,
	moment: Moment,
	way: number,
	index: number,
): void {
	let { isHurt, isTired, phase, thrust, view } = moment;
	let isOpen = thrust !== 0;
	if (view === "up") {
		for (let side of [-1, 1])
			figure.draw(
				flat(
					[
						[x + side * 3, y - 4],
						[x + side * 10, y - 7],
						[x + side * 8, y + 3],
						[x + side * 3, y + 4],
					],
					"e",
				),
			);
		figure.draw(ball(x, y, 6.4, 6, "abc"));
		figure.mark(
			limb(
				[
					[x, y - 5],
					[x, y + 5],
				],
				0.8,
				0.8,
				"e",
			),
		);
		return;
	}
	if (view === "side" || way !== 0) {
		let to = way === 0 ? 1 : way;
		let turned =
			(shape: Shape): Shape =>
			(column, row) =>
				shape(x + (column - x) * to, row);
		figure.draw(
			turned(
				flat(
					[
						[x - 1, y - 4],
						[x - 9, y - 9],
						[x - 8, y - 3],
						[x - 10, y + 2],
						[x - 2, y + 3],
					],
					"e",
				),
			),
		);
		if (isOpen)
			figure.draw(
				turned(
					limb(
						[
							[x + 1, y + 3],
							[x + 8, y + 7],
						],
						2.2,
						1.2,
						"de",
					),
				),
			);
		figure.draw(
			turned(ball(x, y, 6.6, 5.6, "abc")),
			turned(
				limb(
					[
						[x + 3, y + 0.5],
						[x + 10, y + 1],
					],
					3.6,
					2.6,
					"abc",
				),
			),
		);
		if (isOpen) {
			figure.mark(
				turned(pixels(["w..w.w"], x + 5, y + 4)),
				turned(
					limb(
						[
							[x + 4, y + 5],
							[x + 12, y + 5.4 + (index % 2)],
						],
						0.7,
						0.5,
						"r",
					),
				),
			);
		} else
			figure.mark(
				turned(
					limb(
						[
							[x + 5, y + 2.6],
							[x + 12, y + 2.6],
						],
						0.5,
						0.5,
						"o",
					),
				),
			);
		figure.mark(turned(pixels(["o"], x + 11, y - 1)));
		let eye = choose(
			["ooo", "oxx", ".xx"],
			[isHurt, ["o.o", ".o.", "o.o"]],
			[isTired, ["ooo"]],
			[phase > 1, ["ooo", "xxx", "wxx"]],
		);
		figure.mark(turned(pixels(eye, x, y - 3)));
		return;
	}
	for (let side of [-1, 1])
		figure.draw(
			flat(
				[
					[x + side * 3, y - 5],
					[x + side * 11, y - 8],
					[x + side * 9, y - 1],
					[x + side * 10, y + 4],
					[x + side * 3, y + 4],
				],
				"e",
			),
		);
	figure.draw(ball(x, y, 6.6, 6, "abc"), ball(x, y + 4, 5, isOpen ? 5 : 3.8, "abc"));
	if (isOpen)
		figure.mark(
			ball(x, y + 5.4, 3.8, 2.8, "o"),
			pixels(["w....w", "w....w"], x - 3, y + 4),
			limb(
				[
					[x, y + 6],
					[x, y + 10],
				],
				0.8,
				0.5,
				"r",
			),
		);
	else
		figure.mark(
			limb(
				[
					[x - 4, y + 5.5],
					[x + 4, y + 5.5],
				],
				0.5,
				0.5,
				"o",
			),
			pixels(["o..o"], x - 2, y + 3),
		);
	drawEyes(figure, [x, y - 3], moment, ["ooo", "xxo", ".xx"], 1.4);
}

/** Draws the Hydra in a moment. */
function drawHydra(moment: Moment): Figure {
	let { frame, isHurt, isTired, phase, pose, sink, step, thrust, view } = moment;
	let figure = new Figure(108, 96);
	let [x, y]: Point = [54, 84];
	let isDown = pose === "fall" && frame === 1;
	let gather = Math.max(0, -thrust);
	let strike = Math.max(0, thrust);
	let isSide = view === "side";
	let pool = (width: number, key: string): Shape => ball(x, y, width, width * 0.26, key);
	figure.mark(
		pool(43 + (frame % 2), "V"),
		pool(39, "v"),
		pool(36 - (frame % 2), "V"),
		pool(30, "u"),
		pool(28, "V"),
	);
	let necks = NECKS[Math.min(2, phase)]!;
	let tail: Point = isSide ? [x - 34, y - 14 + step * 2] : [x + 38, y - 12 + step * 2];
	figure.draw(
		limb(curve([[x, y - 3], [(x + tail[0]) / 2, y - 4], [tail[0], y - 2], tail]), 6, 1.2, "abc"),
	);
	let body = (): void => {
		figure.draw(ball(x, y - 9 + sink * 0.5, isSide ? 23 : 21, 13, "abc"));
		if (view === "up") {
			figure.draw(
				...[-12, -4, 4].map((place) =>
					flat(
						[
							[x - 4, y - 8 + place],
							[x, y - 17 + place],
							[x + 4, y - 8 + place],
						],
						"e",
					),
				),
			);
		} else {
			let side = isSide ? 9 : 0;
			figure.mark(
				ball(x + side, y - 5, 11, 10, "d"),
				...[-6, -2, 2].map((row) =>
					limb(
						[
							[x + side - 9, y - 4 + row],
							[x + side + 9, y - 4 + row],
						],
						0.5,
						0.5,
						"g",
					),
				),
			);
		}
	};
	if (view !== "up") body();
	for (let [index, [dx, dy]] of necks.entries()) {
		let sway = Math.sin(index * 2.3 + frame * 1.5) * 2 + step;
		let turn = pose === "attack" && index % 2 !== frame % 2 ? 0.35 : 1;
		/** From the side the necks stand in a row, the ones behind over the ones before. */
		let share = index / (necks.length - 1);
		let head: Point = isSide
			? [
					x - 8 + share * 36 + sway - gather * 9 + strike * turn * 16,
					y - 52 + share * 28 + sink - gather * 5 + strike * turn * 14,
				]
			: [
					x + dx + sway - gather * dx * 0.1,
					y + dy + sink - gather * 6 + strike * turn * (view === "up" ? -7 : 25),
				];
		if (isTired)
			head = [
				x + dx * 1.15 + (isSide ? 9 : 0),
				y - 9 + Math.abs(dx) * 0.1 - (dy < -40 ? 13 : 0) + frame,
			];
		if (isHurt) head = [head[0] - (isSide ? 6 : 0), head[1] - 3];
		if (isDown) head = [x + dx * 1.1, y - 3 - (dy < -40 ? 6 : 0)];
		let root: Point = isSide ? [x - 10 + share * 24, y - 13] : [x + dx * 0.35, y - 13];
		let bend: Point =
			isTired || isDown
				? [(root[0] + head[0]) / 2, Math.min(root[1], head[1]) - 9]
				: [isSide ? root[0] - 7 - gather * 4 : root[0] + dx * 0.55, (root[1] + head[1]) / 2 + 3];
		figure.draw(limb(curve([root, bend, head]), 5.4, 4.2, "abc"));
		if (view !== "up" && !isTired && !isDown) {
			figure.mark(
				limb(
					curve([root, bend, head])
						.slice(0, 7)
						.map(([px, py]): Point => [px + (isSide ? 2.6 : Math.sign(dx) * -1.6), py + 0.6]),
					1.6,
					1.2,
					"d",
				),
			);
		}
		let way = choose(Math.sign(dx), [isSide, 1], [view === "up" || Math.abs(dx) < 16, 0]);
		let state = isDown ? { ...moment, isHurt: true } : moment;
		figure.head(head, () => drawSerpent(figure, head, state, way, index));
	}
	if (view === "up") body();
	figure.mark(
		limb(
			curve([
				[x - 22, y + 1],
				[x - 10, y + 4],
				[x + 4, y + 4],
				[x + 22, y + 1],
			]),
			1.6,
			1.6,
			"v",
		),
		limb(
			curve([
				[x - 22, y - 0.5],
				[x - 10, y + 2.4],
				[x + 4, y + 2.4],
				[x + 22, y - 0.5],
			]),
			0.7,
			0.7,
			"u",
		),
	);
	return figure;
}

/** The boss of the flooded ruins. */
export const hydra: CreatureDrawing = {
	width: 108,
	height: 96,
	feet: [54, 86],
	shadow: 0,
	rest: null,
	draw: drawHydra,
	palettes: coatsOf({
		u: "#e0fbff",
		v: "#78c8e8",
		V: "#3878b0",
		a: "#88d068",
		b: "#388858",
		c: "#1c4c48",
		d: "#f0e8a0",
		e: "#d85888",
		f: "#883060",
		g: "#b8a860",
		r: "#f04058",
		x: "#ffe048",
	}),
};
