/**
 * The Boar of the buried forest: all shoulders, with one tall crest of bristles, green with moss, from its brow to its tail.
 * Its great tusks go down before it runs.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Moment } from "../../creatures/creature";
import type { Point } from "../../creatures/figure";
import type { StyleCreature } from "../look";

import { coatsOf } from "../../creatures/creature";
import { ball, choose, curve, Figure, flat, limb, pixels, shaped } from "../../creatures/figure";

/** The size of its drawing and the place of its feet. */
const FRAME = { width: 48, height: 34 } as const;
const FEET: Point = [23, 30];

/** The crest as one piece: big teeth along a line, with the light on the side that faces it. */
function drawCrest(figure: Figure, places: ReadonlyArray<Point>, tall: number, lean: number): void {
	let teeth = places.map(([x, y]): Point[] => [
		[x - 6, y + 3],
		[x - lean, y - tall],
		[x + 6, y + 3],
	]);
	figure.draw(
		...teeth.map((tooth) => flat(tooth, "e")),
		...teeth.map(([left, top, right]) =>
			flat([left!, top!, [(left![0] + right![0]) / 2, left![1]]], "d"),
		),
	);
}

/** A leg: a great ham, a thin shank bent back at the hock, and a split hoof wider than both. */
function drawLeg(figure: Figure, hip: Point, [x, y]: Point, tones: string, bend = -1.8): void {
	let knee: Point = [(hip[0] + x) / 2 - bend * 0.4, (hip[1] + y) / 2 - 0.6];
	figure.draw(shaped([hip, knee, [x + bend, y - 3.4], [x, y - 1.6]], [4.8, 3, 1.5, 1.4], tones));
	figure.draw(
		flat(
			[
				[x - 1.6, y - 2],
				[x + 1.8, y - 2],
				[x + 3, y + 1.4],
				[x - 2.6, y + 1.4],
			],
			"K",
		),
	);
	figure.mark(
		limb(
			[
				[x + 0.4, y],
				[x + 0.4, y + 1],
			],
			0.5,
			0.5,
			"c",
		),
	);
}

/** A tusk that curves up from the corner of its mouth. */
function drawTusk(figure: Figure, [x, y]: Point, way: number): void {
	figure.draw(
		limb(
			curve([
				[x, y],
				[x + way * 3.4, y - 0.6],
				[x + way * 4.4, y - 8.4],
			]),
			1.5,
			0.6,
			"w",
		),
	);
}

/** An eye that looks along its snout, or shuts in pain. */
function eyeOf({ isHurt, isTired }: Moment): string[] {
	return choose(["oo.", "ooo", "oxo"], [isHurt, ["o..", ".oo", "o.."]], [isTired, ["...", "ooo"]]);
}

/** The head from the side: a big wedge that ends in the disc of its snout. */
function drawWedge(figure: Figure, [x, y]: Point, moment: Moment): void {
	let perk = Math.abs(moment.thrust) * 2;
	figure.draw(
		ball(x, y, 7, 6.6, "abc"),
		limb(
			[
				[x + 2, y + 1.6],
				[x + 7, y + 3],
			],
			4.4,
			3.6,
			"abc",
		),
	);
	figure.draw(ball(x + 9.4, y + 2.6, 2.4, 3.6, "nN"));
	figure.mark(pixels(["o", "o"], Math.round(x + 9), Math.round(y + 1.6)));
	drawTusk(figure, [x + 3.4, y + 5.6], 1);
	figure.draw(
		flat(
			[
				[x - 5, y - 3],
				[x - 5 - perk, y - 10],
				[x + 1, y - 4.4],
			],
			"b",
		),
	);
	figure.mark(pixels(eyeOf(moment), Math.round(x + 1), Math.round(y - 3)));
}

/** It from the side, stretched as it runs. */
function drawSide(figure: Figure, moment: Moment): void {
	let { frame, isHurt, isTired, sink, step, thrust } = moment;
	let run = Math.max(0, thrust);
	let paw = Math.max(0, -thrust);
	let push = run * 2 - paw * 2 - (isHurt ? 2 : 0);
	let y = 15 + sink * 0.7 - run;
	drawLeg(figure, [14, y + 5], [13 - step * 2.4 - run * 4, 29 - run], "cc");
	drawLeg(figure, [26 + push, y + 5], [27 + step * 2.4 + run * 5, 29 - run * 3], "cc");
	figure.draw(
		limb(
			curve([
				[9, y - 1],
				[5, y - 3 - run * 2],
				[3.4, y + 1 - run * 4 + (frame % 2)],
			]),
			1.3,
			1.1,
			"c",
		),
	);
	drawCrest(
		figure,
		[
			[11 + push * 0.3, y - 6],
			[18 + push * 0.6, y - 8.4],
			[25 + push, y - 8.6],
		],
		7 + paw * 1.6,
		4 + run * 2,
	);
	figure.draw(
		ball(14 + push * 0.3, y + 1, 7.6, 6.4, "abc"),
		ball(22 + push * 0.8, y, 9.6, 8, "abc"),
	);
	drawLeg(figure, [13, y + 5], [12 + step * 2.4 - run * 5, 29.4 - run], "abc");
	drawLeg(
		figure,
		[25 + push, y + 5],
		[25 - step * 2.4 + run * 7 - paw * 4, 29.4 - run * 3 - paw * 2.4],
		"abc",
	);
	let head: Point = [31 + push * 1.2, y + 1 + paw * 4 + run * 3 + (isTired ? 4 : 0)];
	figure.head([head[0] - 4, head[1]], () => drawWedge(figure, head, moment));
}

/** The face from the front, with the snout in the middle and a tusk at each side of it. */
function drawFace(figure: Figure, [x, y]: Point, moment: Moment): void {
	let perk = Math.abs(moment.thrust);
	for (let side of [-1, 1])
		figure.draw(
			flat(
				[
					[x + side * 2, y - 4],
					[x + side * (8.4 + perk), y - 9.4],
					[x + side * 8, y - 1],
				],
				"b",
			),
		);
	figure.draw(ball(x, y - 0.6, 8.6, 6.8, "abc"), ball(x, y + 3, 6, 4.4, "abc"));
	figure.draw(ball(x, y + 3.6, 4.4, 3.2, "nN"));
	figure.mark(pixels(["o..o", "o..o"], Math.round(x - 2), Math.round(y + 2.6)));
	for (let side of [-1, 1]) drawTusk(figure, [x + side * 5, y + 6], side);
	let eye = eyeOf(moment);
	let mirrored = eye.map((row) => Array.from(row).reverse().join(""));
	figure.mark(
		pixels(eye, Math.round(x - 6), Math.round(y - 3)),
		pixels(mirrored, Math.round(x + 3), Math.round(y - 3)),
	);
}

/** The crest seen along its length, a fan of three teeth. */
function drawFan(figure: Figure, x: number, y: number, tall: number): void {
	drawCrest(
		figure,
		[
			[x - 5, y + 2],
			[x + 5, y + 2],
		],
		tall - 2,
		0,
	);
	drawCrest(figure, [[x, y]], tall, 0);
}

/** It from the front: the ridge stands behind a head that takes up most of it. */
function drawDown(figure: Figure, moment: Moment): void {
	let { isHurt, isTired, sink, step, thrust } = moment;
	let run = Math.max(0, thrust);
	let paw = Math.max(0, -thrust);
	let y = 14 + sink * 0.7;
	for (let side of [-1, 1])
		drawLeg(figure, [23 + side * 6, 21], [23 + side * 6.6, 27.6], "cc", side);
	drawFan(figure, 23, y - 8, 8 + paw * 1.6);
	figure.draw(ball(23, y + 1, 10.4, 8.6, "bbc"));
	for (let side of [-1, 1]) {
		let lift = Math.max(0, step * side) * 1.6 + run * 2 + (side > 0 ? paw * 3 : 0);
		drawLeg(figure, [23 + side * 4.6, 22], [23 + side * (4.8 + run * 2), 29.4 - lift], "abc", side);
	}
	let head: Point = [23, y + 3 + paw * 3 + run * 4 + choose(0, [isTired, 4], [isHurt, -2])];
	figure.head([23, head[1] - 3], () => drawFace(figure, head, moment));
}

/** It from behind: a round rump with its tail, and the ridge that parts it in two. */
function drawUp(figure: Figure, moment: Moment): void {
	let { frame, isTired, sink, step, thrust } = moment;
	let run = Math.max(0, thrust);
	let paw = Math.max(0, -thrust);
	let y = 16.4 + sink * 0.7 - run;
	for (let side of [-1, 1])
		drawLeg(figure, [23 + side * 5, 22], [23 + side * (5.4 + run), 26 - run * 2], "cc", side);
	let head: Point = [23, y - 8 + paw * 3 - run * 2 + (isTired ? 3 : 0)];
	figure.head([23, head[1] + 4], () => {
		for (let side of [-1, 1]) {
			drawTusk(figure, [23 + side * 5, head[1] + 2], side);
			figure.draw(
				flat(
					[
						[23 + side * 2, head[1] - 2],
						[23 + side * 6.4, head[1] - 7],
						[23 + side * 6.4, head[1] + 1],
					],
					"b",
				),
			);
		}
		figure.draw(ball(23, head[1], 7, 5.6, "abc"));
	});
	figure.draw(ball(23, y - 1, 10.4, 8, "abc"));
	for (let side of [-1, 1]) {
		let lift = Math.max(0, step * side) * 1.6 + run * (side > 0 ? 3 : 1);
		drawLeg(figure, [23 + side * 5, y + 5], [23 + side * (5.4 + run), 29.4 - lift], "abc", side);
	}
	figure.draw(ball(23, y + 2, 8.8, 7, "abc"));
	drawCrest(
		figure,
		[0, 1, 2].map((row): Point => [23, y - 6 + row * 4]),
		8 + paw * 1.4,
		0,
	);
	let sway = step + (frame % 2) - 0.5;
	figure.draw(
		limb(
			curve([
				[23, y + 3],
				[25 + sway, y + 6 - run * 4],
				[22 + sway, y + 9 - run * 8],
			]),
			1.3,
			1.1,
			"c",
		),
	);
}

/** Draws it in a moment. */
function drawBoar(moment: Moment): Figure {
	let figure = new Figure(FRAME.width, FRAME.height);
	({ down: drawDown, side: drawSide, up: drawUp })[moment.view](figure, moment);
	return figure;
}

/** The Boar. */
export const BOAR: StyleCreature = {
	head: 25,
	drawing: {
		...FRAME,
		feet: FEET,
		shadow: 1.3,
		rest: "back",
		draw: drawBoar,
		palettes: coatsOf({
			a: "#d89c68",
			b: "#a86840",
			c: "#744034",
			d: "#a8d850",
			e: "#5c9838",
			f: "#386438",
			n: "#ffb8a8",
			N: "#d87878",
			K: "#40283c",
			x: "#fff0a0",
		}),
	},
};
