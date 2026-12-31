/**
 * The prism heron. Part of those who wander the dungeon.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { CreatureDrawing, Moment } from "../creature";
import type { Point } from "../figure";

import { coatsOf } from "../creature";
import { Figure, ball, curve, flat, limb } from "../figure";

import { drawEye } from "./draw-eye";

/** A wing of glass blades from a shoulder, as far open as a number from 0 to 1 says. */
function drawWing(figure: Figure, [x, y]: Point, side: number, open: number): void {
	let blades = ["c", "e", "b", "d"];
	for (let [index, key] of blades.entries()) {
		let far = 11 + open * 7 - index * 1.6;
		let rise = open * (13 - index * 5) - 6 - index * 2;
		let tip: Point = [x + side * far, y - rise];
		figure.draw(flat([[x, y - 3 + index], tip, [x + side * 3, y + 4 + index]], key));
	}
}

/** The heron's head, a wedge of glass with its crest and its beak, toward a direction. */
function drawBeak(figure: Figure, [x, y]: Point, tip: Point, moment: Moment): void {
	figure.draw(
		flat(
			[
				[x - 3, y - 2],
				[x - 10, y - 5],
				[x - 2, y + 1],
			],
			"e",
		),
		ball(x, y, 4.4, 3.8, "abc"),
	);
	figure.draw(limb([[x + 2.5, y + 0.5], tip], 1.9, 0.6, "gG"));
	drawEye(figure, [x + 1, y - 1], moment);
}

/** The faces a body of glass is cut in, which split the light in colors. */
function cutFacets(figure: Figure, [x, y]: Point): void {
	figure.mark(
		flat(
			[
				[x - 5, y - 3],
				[x, y - 5],
				[x - 1, y + 1],
			],
			"w",
		),
		flat(
			[
				[x, y - 5],
				[x + 5, y - 2],
				[x - 1, y + 1],
			],
			"d",
		),
		flat(
			[
				[x + 5, y - 2],
				[x + 3, y + 4],
				[x - 1, y + 1],
			],
			"e",
		),
		flat(
			[
				[x - 5, y - 3],
				[x - 1, y + 1],
				[x - 4, y + 4],
			],
			"f",
		),
	);
}

/** The bands of color along a neck of glass. */
function bandNeck(figure: Figure, joints: ReadonlyArray<Point>): void {
	for (let [index, key] of ["f", "e", "d"].entries()) {
		let at = joints[2 + index * 3];
		if (at !== undefined) figure.mark(ball(at[0], at[1], 1.8, 1.2, key));
	}
}

/** The heron from the side: its neck folds back before the thrust, and goes all the way out in it. */
function drawHeronSide(figure: Figure, moment: Moment): void {
	let { isHurt, isTired, sink, step, thrust } = moment;
	let gather = Math.max(0, -thrust);
	let rush = Math.max(0, thrust);
	let y = 34 + sink;
	for (let side of [-1, 1]) {
		let foot = 24 + side * 2 + step * side * 5;
		let lifted = Math.max(0, step * side) * 3;
		figure.draw(
			limb(
				[
					[24 + side, y + 5],
					[23 + side * 2, 48],
					[foot, 58 - lifted],
				],
				1.1,
				0.8,
				"gG",
			),
		);
		figure.draw(
			limb(
				[
					[foot - 1, 59 - lifted],
					[foot + 4, 59 - lifted],
				],
				0.8,
				0.6,
				"G",
			),
		);
	}
	figure.draw(
		flat(
			[
				[14, y - 2],
				[4, y + 5],
				[8, y + 7],
				[18, y + 5],
			],
			"c",
		),
	);
	figure.draw(ball(22, y, 10.5, 7, "abc"));
	let head: Point = [
		27 - gather * 3 + rush * 8 - (isHurt ? 4 : 0),
		11 + sink + rush * 13 - gather + (isTired ? 5 : 0),
	];
	let neck = curve([[29, y - 2], [32 + rush * 3, y - 8], [24 + rush * 9, y - 14 + rush * 4], head]);
	figure.draw(limb(neck, 3, 2, "abc"));
	bandNeck(figure, neck);
	cutFacets(figure, [26, y]);
	figure.head([head[0], head[1] + 3], () => {
		let tip: Point = [head[0] + 14, head[1] + 2 + rush * 2 + (isTired ? 4 : 0)];
		drawBeak(figure, head, tip, moment);
	});
	drawWing(figure, [23, y], -1, Math.max(gather, isHurt ? 0.6 : 0));
}

/** The heron from the front or from behind, its wings half open while it splits the light. */
function drawHeronFront(figure: Figure, moment: Moment): void {
	let { isHurt, isTired, sink, step, thrust, view } = moment;
	let gather = Math.max(0, -thrust);
	let rush = Math.max(0, thrust);
	let isUp = view === "up";
	let y = 34 + sink;
	for (let side of [-1, 1]) {
		let lifted = Math.max(0, step * side) * 3;
		figure.draw(
			limb(
				[
					[24 + side * 3, y + 5],
					[24 + side * 3.5, 58 - lifted],
				],
				1.1,
				0.8,
				"gG",
			),
		);
		figure.draw(
			limb(
				[
					[22 + side * 4, 59 - lifted],
					[26 + side * 4, 59 - lifted],
				],
				0.8,
				0.8,
				"G",
			),
		);
	}
	let open = Math.max(gather, rush * 0.7, isHurt ? 0.5 : 0);
	if (!isUp) for (let side of [-1, 1]) drawWing(figure, [24 + side * 5, y], side, open);
	figure.draw(ball(24, y, 8, 8, "abc"));
	let way = isUp ? -1 : 1;
	let head: Point = [24, 12 + sink + (isTired ? 5 : 0) + rush * (isUp ? 0 : 10) - gather * 2];
	let bend = isTired ? 4 : 2;
	let neck = curve([[24, y - 4], [24 + bend, y - 11], head]);
	figure.draw(limb(neck, 3, 2.1, "abc"));
	bandNeck(figure, neck);
	if (!isUp) cutFacets(figure, [24, y + 1]);
	if (isUp) for (let side of [-1, 1]) drawWing(figure, [24 + side * 4, y - 1], side, open);
	figure.head([24, head[1] + 3], () => {
		let [x, top] = head;
		figure.draw(
			flat(
				[
					[x - 2, top - 2],
					[x, top - 8],
					[x + 2, top - 2],
				],
				"e",
			),
		);
		if (isUp)
			figure.draw(
				limb(
					[
						[x, top],
						[x, top + way * (4 + rush * 6)],
					],
					1.7,
					0.6,
					"gG",
				),
			);
		figure.draw(ball(x, top, 4.4, 4, "abc"));
		if (isUp) return;
		drawEye(figure, [x - 2, top - 1], moment);
		drawEye(figure, [x + 3, top - 1], moment);
		figure.draw(
			limb(
				[
					[x, top + 2],
					[x, top + 9 + rush * 4],
				],
				1.9,
				0.6,
				"gG",
			),
		);
	});
}

/** The prism heron. */
export const prismHeron: CreatureDrawing = {
	width: 48,
	height: 62,
	feet: [24, 59],
	shadow: 1,
	rest: "side",
	draw: (moment) => {
		let figure = new Figure(48, 62);
		if (moment.view === "side") drawHeronSide(figure, moment);
		else drawHeronFront(figure, moment);
		return figure;
	},
	palettes: coatsOf({
		a: "#f0ffff",
		b: "#98dcf0",
		c: "#4c88c0",
		d: "#fff0a0",
		e: "#f088b8",
		f: "#9858c0",
		g: "#f8d078",
		G: "#a87038",
		x: "#403070",
	}),
};
