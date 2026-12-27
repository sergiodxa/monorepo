/**
 * The Giant Toad: wider than it is tall, with eyes that stick out of its head, a mouth from side to side and plates
 * of hard warts on its back, which fall off once they are broken.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Moment } from "../../creatures/creature";
import type { Point } from "../../creatures/figure";
import type { StyleCreature } from "../look";

import { coatsOf } from "../../creatures/creature";
import { ball, choose, Figure, limb } from "../../creatures/figure";

/** Where the warts of its back are from its middle, with their size, seen from the front or behind and from its side. */
const WARTS = {
	front: [
		[-11, -5, 3],
		[11, -5, 3],
		[-14, 0, 2.6],
		[14, 0, 2.6],
	],
	side: [
		[-11, -4, 3.2],
		[-5, -9, 3.4],
		[2, -10, 2.6],
		[-8, 0, 2.2],
	],
	back: [
		[-9, -6, 3.4],
		[0, -8, 3.6],
		[9, -6, 3.4],
		[-5, 0, 2.8],
		[5, 0, 2.8],
		[-13, 0, 2.4],
		[13, 0, 2.4],
	],
} as const;

/** One of its eyes, which bulge over its head. */
function drawEye(figure: Figure, [x, y]: Point, { isHurt, view }: Moment): void {
	figure.draw(ball(x, y, 3.8, 3.8, "abc"));
	if (view === "up") return;
	if (isHurt) {
		figure.mark(
			limb(
				[
					[x - 2, y + 0.4],
					[x + 2, y + 0.4],
				],
				0.6,
				0.6,
				"o",
			),
		);
		return;
	}
	figure.mark(ball(x, y + 0.4, 2.6, 2.5, "x"), ball(x, y + 0.6, 1.9, 0.8, "o"));
}

/** A hind leg, folded beside its body or stretched behind it as it jumps. */
function drawLeg(figure: Figure, hip: Point, side: number, leap: number, lifted: number): void {
	let knee: Point = [hip[0] + side * (5 + leap * 2), hip[1] - 4 + leap * 8];
	let foot: Point = [hip[0] + side * (3 + leap * 7), hip[1] + 5 + leap * 5 - lifted];
	figure.draw(limb([hip, knee], 4.4, 3.4, "abc"), limb([knee, foot], 2.6, 2, "bc"));
	figure.draw(ball(foot[0] + side * 1.6, foot[1] + 0.4, 4, 1.7, "bc"));
}

/** It from its side, facing right. */
function drawSide(figure: Figure, moment: Moment, [x, y]: Point): void {
	let { isBare, step, thrust } = moment;
	let leap = Math.max(0, thrust);
	let gather = Math.max(0, -thrust);
	let foot = 36 - leap * 3;
	figure.draw(
		limb(
			[
				[x + 7, y + 3],
				[x + 10 + leap * 6 + step * 2, foot - leap * 6],
			],
			2.6,
			1.8,
			"bc",
		),
		ball(x + 12 + leap * 7 + step * 2, foot - leap * 6, 3, 1.5, "bc"),
	);
	figure.draw(
		limb(
			[
				[x - 9, y + 4 + leap],
				[x + 6, y - 2 - leap * 2],
			],
			10,
			8.6,
			"abc",
		),
	);
	if (!isBare)
		for (let [across, down, size] of WARTS.side)
			figure.draw(ball(x + across, y + down, size, size, "gGh"));
	drawLeg(figure, [x - 9, y + 5], -1, leap, Math.max(0, -step) * 2);
	figure.head([x + 7, y + 2], () => {
		let head: Point = [x + 11, y - 2 - leap * 2 + gather];
		if (gather > 0)
			figure.draw(ball(head[0] + 2, head[1] + 7, 5 + gather * 3, 4 + gather * 2, "de"));
		figure.draw(ball(head[0], head[1], 8.6, 6.4, "abc"));
		figure.draw(ball(head[0] + 1.4, head[1] + 4, 7.4, 3.4, "def"));
		figure.mark(
			limb(
				[
					[head[0] - 4, head[1] + 3],
					[head[0] + 8.4, head[1] + 1.4],
				],
				0.7,
				0.7,
				"o",
			),
		);
		drawEye(figure, [head[0] + 0.6, head[1] - 6], moment);
	});
}

/** It from the front or from behind. */
function drawFacing(figure: Figure, moment: Moment, [x, y]: Point): void {
	let { isBare, step, thrust, view } = moment;
	let isUp = view === "up";
	let leap = Math.max(0, thrust);
	let gather = Math.max(0, -thrust);
	for (let side of [-1, 1])
		drawLeg(figure, [x + side * 10, y + 4], side, leap * 0.6, Math.max(0, step * side) * 2);
	figure.draw(ball(x, y, 15.4 - leap * 1.4, 11 + leap * 1.6, "abc"));
	if (!isUp) figure.mark(ball(x, y + 5, 10, 6, "de"));
	if (!isBare)
		for (let [across, down, size] of isUp ? WARTS.back : WARTS.front)
			figure.draw(ball(x + across, y + down, size, size, "gGh"));
	for (let side of [-1, 1]) {
		let hand: Point = [x + side * (7 + leap * 5), 36 - leap * 5 - Math.max(0, -step * side) * 2];
		if (!isUp)
			figure.draw(limb([[x + side * 9, y + 4], hand], 2.4, 1.9, "bc"), ball(...hand, 3, 1.5, "bc"));
	}
	figure.head([x, y - 3], () => {
		let top = y - 7 + gather - (isUp ? 1 : 0);
		if (gather > 0 && !isUp) figure.draw(ball(x, top + 10, 8 + gather * 3, 4 + gather * 2.6, "de"));
		figure.draw(ball(x, top, 11.4, 6.4, "abc"));
		if (!isUp) {
			figure.draw(ball(x, top + 4, 10.4, 3.4, "def"));
			figure.mark(
				limb(
					[
						[x - 9, top + 1.6],
						[x, top + 3.4],
						[x + 9, top + 1.6],
					],
					0.7,
					0.7,
					"o",
				),
			);
		}
		for (let side of [-1, 1]) drawEye(figure, [x + side * 7, top - 5], moment);
	});
}

/** Draws it in a moment: it squats as its throat fills, and jumps with its legs stretched. */
function drawToad(moment: Moment): Figure {
	let { isHurt, isTired, sink, thrust, view } = moment;
	let figure = new Figure(56, 42);
	let isSide = view === "side";
	let down = sink + (isTired ? 1 : 0) + Math.max(0, -thrust) * 1.4 - Math.max(0, thrust) * 3;
	let back = isSide ? choose(-1, [isHurt, -3]) : 0;
	let middle: Point = [28 + back, 26 + down];
	if (isSide) drawSide(figure, moment, middle);
	else drawFacing(figure, moment, middle);
	return figure;
}

/** The Giant Toad. */
export const TOAD: StyleCreature = {
	head: 24,
	poses: { "toad-tongue": "signal" },
	drawing: {
		width: 56,
		height: 42,
		feet: [28, 37],
		shadow: 1.7,
		rest: "back",
		draw: drawToad,
		palettes: coatsOf({
			a: "#b8c868",
			b: "#788c40",
			c: "#44562c",
			d: "#fff0b8",
			e: "#d8b878",
			f: "#987850",
			g: "#ffd0a0",
			G: "#c87c50",
			h: "#7c4438",
			x: "#ffa030",
		}),
	},
};
