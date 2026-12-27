/**
 * The Young Bull: a hump of dark muscle over thin legs, a pale muzzle, and horns wider than its body. It lowers
 * its head to run, and its horns are the first thing that arrives.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Moment } from "../../creatures/creature";
import type { Point } from "../../creatures/figure";
import type { StyleCreature } from "../look";

import { coatsOf } from "../../creatures/creature";
import { ball, choose, curve, Figure, limb, pixels } from "../../creatures/figure";

/** A horn from its root out to one side and up to its tip. */
function drawHorn(figure: Figure, [x, y]: Point, side: number, up: number): void {
	figure.draw(
		limb(
			curve([
				[x, y],
				[x + side * 5, y - 0.6],
				[x + side * 7.4, y - 5 * up],
				[x + side * 6.6, y - 8.6 * up],
			]),
			2.1,
			0.5,
			"hHk",
		),
	);
}

/** A horn as it is seen from its side: forward from the brow, with its tip up. */
function drawLongHorn(figure: Figure, [x, y]: Point): void {
	figure.draw(
		limb(
			curve([
				[x, y],
				[x + 4, y - 3.4],
				[x + 8, y - 3.6],
				[x + 11, y - 7.4],
			]),
			2.2,
			0.5,
			"hHk",
		),
	);
}

/** An eye on its dark face: shut in pain, or lit under a brow. */
function drawEye(figure: Figure, [x, y]: Point, isHurt: boolean, side: number): void {
	let open = side < 0 ? ["oo.", "xoo", "xx."] : [".oo", "oox", ".xx"];
	figure.mark(pixels(isHurt ? ["o.o", ".o.", "o.o"] : open, Math.round(x - 1), Math.round(y)));
}

/** A leg from the body to its hoof. */
function drawLeg(figure: Figure, [x, y]: Point, [toX, toY]: Point, tones: string): void {
	figure.draw(
		limb(
			[
				[x, y],
				[(x + toX) / 2 + 0.6, (y + toY) / 2],
				[toX, toY],
			],
			2.7,
			1.5,
			tones,
		),
		ball(toX + 0.3, toY + 0.8, 2, 1.4, "K"),
	);
}

/** It from its side: the hump high, the hind low, and the head that hangs before it. */
function drawSide(figure: Figure, moment: Moment): void {
	let { isHurt, isTired, sink, step, thrust } = moment;
	let run = Math.max(0, thrust);
	let paw = Math.max(0, -thrust);
	let back = 21 + sink - run;
	let ground = 38;
	drawLeg(figure, [18, back + 6], [16 - step * 3 - run * 6, ground - run * 2], "cc");
	drawLeg(figure, [37, back + 6], [36 + step * 3 + run * 7, ground - run * 4], "cc");
	figure.draw(
		limb(
			curve([
				[13, back],
				[8, back + 2 - run * 5],
				[6 - run * 3, back + 9 - run * 11],
			]),
			1.3,
			0.8,
			"bc",
		),
		ball(6 - run * 3, back + 10 - run * 11, 1.9, 2.2, "K"),
	);
	figure.draw(
		ball(19, back + 2, 8, 7, "abc"),
		ball(27, back + 1, 9, 7, "abc"),
		ball(36, back - 2, 9.4, 9.4, "abc"),
	);
	figure.mark(ball(33, back - 8.5, 1.4, 1, "a"), ball(37, back + 5.4, 4, 1.6, "c"));
	drawLeg(figure, [16, back + 6], [15 + step * 3 - run * 7, ground + 0.6 - run * 3], "abc");
	drawLeg(
		figure,
		[34, back + 6],
		[34 - step * 3 + run * 9 - paw * 4, ground + 0.6 - run * 5 - paw * 4],
		"abc",
	);
	let head: Point = [
		45 + run * 3 - (isHurt ? 3 : 0),
		back + choose(1 + paw * 5 + run * 5, [isTired, 8]),
	];
	figure.head([head[0] - 7, head[1]], () => {
		let [x, y] = head;
		drawLongHorn(figure, [x - 2, y - 5.4]);
		figure.draw(
			ball(x - 1, y, 5.6, 5.6, "abc"),
			limb(
				[
					[x + 1, y + 1],
					[x + 5, y + 5],
				],
				4,
				3.2,
				"abc",
			),
			ball(x + 6, y + 6, 3.4, 2.8, "de"),
		);
		figure.draw(
			limb(
				[
					[x - 4, y - 3],
					[x - 8, y - 2],
				],
				1.6,
				0.8,
				"bc",
			),
		);
		figure.mark(
			ball(x + 7.5, y + 5.6, 0.8, 0.8, "o"),
			limb(
				[
					[x + 5, y + 8],
					[x + 8, y + 8],
				],
				0.5,
				0.5,
				"f",
			),
		);
		drawLongHorn(figure, [x + 0.6, y - 2.6]);
		drawEye(figure, [x + 2, y - 2], isHurt, 1);
	});
}

/** It from its front: the head below the hump, and the horns to both sides. */
function drawDown(figure: Figure, moment: Moment): void {
	let { isHurt, isTired, sink, step, thrust } = moment;
	let run = Math.max(0, thrust);
	let paw = Math.max(0, -thrust);
	let x = 28;
	for (let side of [-1, 1])
		drawLeg(figure, [x + side * 6, 28], [x + side * 7.4, 35 - run * 3], "cc");
	figure.draw(ball(x, 19 + sink, 10.4, 9.6, "abc"), ball(x, 25 + sink, 9, 7.4, "abc"));
	figure.mark(ball(x - 3, 11.4 + sink, 2.2, 1, "a"));
	for (let side of [-1, 1]) {
		let lift = Math.max(0, step * side) * 2 + (side > 0 ? paw * 4 : 0) + run * 2;
		drawLeg(figure, [x + side * 5, 29], [x + side * (5 + run * 2), 38.4 - lift], "abc");
	}
	let y = 22 + sink * 0.6 + choose(paw * 4 + run * 5, [isTired, 6], [isHurt, -2]);
	figure.head([x, y - 4], () => {
		for (let side of [-1, 1]) {
			figure.draw(
				limb(
					[
						[x + side * 5, y - 2],
						[x + side * 9, y],
					],
					1.8,
					0.9,
					"bc",
				),
			);
			drawHorn(figure, [x + side * 3.6, y - 4], side, 1);
		}
		figure.draw(
			ball(x, y, 6.2, 6, "abc"),
			ball(x, y + 5, 4.6, 5, "abc"),
			ball(x, y + 8, 4.6, 3.2, "de"),
		);
		figure.mark(
			pixels(["o....o"], x - 3, Math.round(y + 7)),
			pixels(["ffff"], x - 2, Math.round(y + 10)),
		);
		figure.mark(ball(x, y - 3, 1.6, 2.4, "a"));
		for (let side of [-1, 1])
			drawEye(figure, [x + side * 3.6 - (side < 0 ? 0.6 : 0), y], isHurt, side);
	});
}

/** It from behind: the rump and its tail, with the hump and the horns past them. */
function drawUp(figure: Figure, moment: Moment): void {
	let { isHurt, isTired, sink, step, thrust } = moment;
	let run = Math.max(0, thrust);
	let paw = Math.max(0, -thrust);
	let x = 28;
	for (let side of [-1, 1]) drawLeg(figure, [x + side * 5, 28], [x + side * 5.4, 35], "cc");
	let y = 10 + sink + choose(paw * 3 - run * 3, [isTired, 4], [isHurt, 2]);
	figure.head([x, y + 6], () => {
		for (let side of [-1, 1]) {
			figure.draw(
				limb(
					[
						[x + side * 4, y + 1],
						[x + side * 9, y + 2],
					],
					1.8,
					0.9,
					"bc",
				),
			);
			drawHorn(figure, [x + side * 3.6, y], side, 1);
		}
		figure.draw(ball(x, y + 2, 6, 5, "abc"));
	});
	figure.draw(ball(x, 19 + sink - run * 2, 10.6, 9, "abc"));
	for (let side of [-1, 1]) {
		let lift = Math.max(0, step * side) * 2 + run * (side > 0 ? 3 : 1);
		drawLeg(figure, [x + side * 6, 29], [x + side * (6 + run), 38.4 - lift], "abc");
	}
	figure.draw(ball(x, 26 + sink - run, 9.4, 8, "abc"));
	figure.mark(
		limb(
			[
				[x - 6, 20 + sink - run],
				[x + 6, 20 + sink - run],
			],
			0.7,
			0.7,
			"c",
		),
	);
	let sway = step * 3 + (moment.frame % 2) * 2 - 1;
	let end: Point = [x + 5 + sway + run * 4, 30 + sink - run * 14 - paw * 6];
	figure.draw(
		limb(
			curve([[x, 20 + sink - run], [x + 3 + sway * 0.4, 24 + sink - run * 4], end]),
			1.3,
			0.8,
			"bc",
		),
		ball(end[0], end[1] + 1, 1.9, 2.4, "K"),
	);
}

/** Draws it in a moment. */
function drawBull(moment: Moment): Figure {
	let figure = new Figure(60, 42);
	({ down: drawDown, side: drawSide, up: drawUp })[moment.view](figure, moment);
	return figure;
}

/** The Young Bull. */
export const YOUNG_BULL: StyleCreature = {
	head: 32,
	drawing: {
		width: 60,
		height: 42,
		feet: [28, 38],
		shadow: 1.5,
		rest: "back",
		draw: drawBull,
		palettes: coatsOf({
			a: "#b06848",
			b: "#7c4034",
			c: "#4c2630",
			d: "#ecd0b0",
			e: "#c49878",
			f: "#80503c",
			h: "#fff4d8",
			H: "#dcc098",
			k: "#94745c",
			K: "#2c2028",
			x: "#ffd048",
		}),
	},
};
