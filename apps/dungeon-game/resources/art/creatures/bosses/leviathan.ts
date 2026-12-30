/**
 * Leviathan, longer than any room: only its arches come out of the water it brings with it, one behind another, under
 * a sail that opens as it gets angry. Its head is that of a deep fish, with long barbels and a crest of fins.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { CreatureDrawing, Moment } from "../creature";
import type { Figure, Point } from "../figure";
import type { LargeFigure } from "../large-figure";

import { HEAVY, ownCoatsOf } from "../creature";
import { ball, choose, flat, limb } from "../figure";

import type { Place } from "./great";

import {
	alongOf,
	canvasOf,
	effortOf,
	endOf,
	eyeOf,
	jawsOf,
	lengthOf,
	lineOf,
	platesOf,
	poised,
	turned,
} from "./great";

const CANVAS = { width: 216, height: 156, feet: [112, 120], scale: 1.1 } as const;
const { figure, size } = canvasOf(CANVAS);

/** A place by how far it is from the feet: ahead of them, and over the floor. */
function at(across: number, up: number): Point {
	return [CANVAS.feet[0] + across, CANVAS.feet[1] - up];
}

/** The water around a part that comes out of it, in rings that open and close. */
function drawFoam(figure: LargeFigure, [x, y]: Point, wide: number, frame: number): void {
	let open = wide + (frame % 2) * 1.6;
	figure.mark(
		ball(x, y, open, open * 0.3, "B"),
		ball(x, y, open - 2.4, open * 0.3 - 1.2, "u"),
		ball(x, y, open - 5, open * 0.3 - 2.4, "B"),
	);
}

/** The drops that stand where its body meets the water, over the body itself. */
function drawEdge(figure: LargeFigure, [x, y]: Point, wide: number, frame: number): void {
	let way = frame % 2 === 0 ? 1 : -1;
	figure.mark(
		ball(x, y + wide * 0.56, wide + 3, wide * 0.66, "B"),
		limb(
			[
				[x - wide, y - 1],
				[x - wide * 0.4, y + 2],
				[x + wide * 0.4, y + 2],
				[x + wide, y - 1],
			],
			1.6,
			1.6,
			"u",
		),
		ball(x - wide * 0.9, y - 3 - way, 1.4, 1.4, "u"),
		ball(x + wide * 0.8, y - 3 + way, 1.4, 1.4, "u"),
	);
}

/** One fin of the sail over a back, taller the more it is opened. */
function sail(on: Place, long: number, tall: number, isLit: boolean) {
	return [
		flat(
			[on(-long * 0.5, 2), on(-long * 0.62, tall), on(long * 0.1, tall * 0.7), on(long * 0.5, 2)],
			"e",
		),
		limb([on(-long * 0.3, 2), on(-long * 0.56, tall)], 1.1, 0.7, isLit ? "d" : "f"),
	];
}

/** How open its sail is. */
function openOf({ isTired, phase, thrust }: Moment): number {
	return choose(1 + phase * 0.16, [isTired, 0.55], [thrust < 0, 1.3 + phase * 0.16]);
}

/** An arch of its body, which rises from the water and goes back into it. */
function drawArch(
	figure: LargeFigure,
	{ from, thick, to, up }: { from: number; to: number; up: number; thick: number },
	moment: Moment,
	depth = 0,
): void {
	let middle = (from + to) / 2;
	let [start, end] = [at(from, depth), at(to, depth)];
	let line = lineOf([
		start,
		at(from + (middle - from) * 0.42, up * 0.8 + depth),
		at(middle, up + depth),
		at(to - (to - middle) * 0.42, up * 0.8 + depth),
		end,
	]);
	drawFoam(figure, start, thick + 7, moment.frame);
	drawFoam(figure, end, thick + 7, moment.frame + 1);
	figure.draw(
		...alongOf(line, 1, (on, share, long) =>
			sail(
				on,
				long * 0.6,
				thick + 12 * Math.sin(share * Math.PI) * openOf(moment),
				moment.phase > 0,
			),
		),
		...lengthOf(line, () => thick, "abc"),
	);
	figure.mark(
		...alongOf(line, -1, (on) => [limb([on(-2, thick * 0.6), on(2, thick * 0.72)], 1.7, 1.7, "d")]),
	);
	if (moment.phase > 0)
		figure.mark(
			...alongOf(line, 1, (on) => [ball(...on(0, 0), 1.5, 1.5, moment.phase > 1 ? "y" : "e")]),
		);
	drawEdge(figure, start, thick + 1, moment.frame);
	drawEdge(figure, end, thick + 1, moment.frame + 1);
}

/** Its tail out of the water, with a fin like the moon. */
function drawFluke(
	figure: LargeFigure,
	[x, y]: Point,
	up: number,
	lean: number,
	frame: number,
): void {
	let line = lineOf([
		[x, y],
		[x + lean * 0.2, y - up * 0.6],
		[x + lean, y - up],
	]);
	let on = endOf(line);
	drawFoam(figure, [x, y], 12, frame);
	figure.draw(...lengthOf(line, (share) => 6.4 - share * 3.6, "abc"));
	figure.draw(
		flat(
			[on(-3, 0), on(4, 9), on(16, 18), on(11, 6), on(8, 0), on(11, -6), on(16, -18), on(4, -9)],
			"e",
		),
		limb([on(-4, 0), on(6, 0)], 2.8, 1.2, "b"),
	);
	drawEdge(figure, [x, y], 7, frame + 1);
}

/** Its head from the side: a long flat snout full of thin teeth, barbels and a crest of three fins. */
function drawSideHead(figure: LargeFigure, place: Point, moment: Moment): void {
	let { gape, pitch } = jawsOf(moment);
	let on = turned(place, pitch);
	let wave = moment.frame % 2 === 0 ? 2 : -1;
	let open = openOf(moment);
	let lit = moment.phase > 0 ? "d" : "f";
	figure.draw(
		...[
			[-4, -26, -14],
			[-8, -30, -2],
			[-7, -25, 11],
		].flatMap(([root, along, down]) => [
			flat(
				[
					on(root! + 8, down! * 0.3 - 3),
					on(along! * open, down! * open),
					on(root! - 1, down! * 0.4 + 5),
				],
				"e",
			),
			limb([on(root! + 4, down! * 0.3), on(along! * open * 0.94, down! * open)], 1.3, 0.8, lit),
		]),
	);
	figure.draw(
		limb([on(0, 6), on(14, 8 + gape * 0.7), on(31, 5 + gape)], 5.4, 2.8, "bc"),
		...(gape > 0
			? [flat([on(4, 3), on(33, 3), on(31, 4 + gape * 0.86), on(8, 7 + gape * 0.5)], "r")]
			: []),
	);
	figure.mark(
		...[13, 19, 25, 30].map((ahead) =>
			flat(
				[
					on(ahead - 1.2, 5.6 + gape * 0.86),
					on(ahead + 1.2, 5.6 + gape * 0.86),
					on(ahead, 1.4 + gape * 0.86),
				],
				"w",
			),
		),
	);
	figure.draw(
		ball(...on(0, 0), 12, 10, "abc"),
		limb([on(6, 0), on(20, 1.6), on(33, 0.6)], 7.6, 3.6, "abc"),
	);
	figure.mark(
		...[14, 20, 26, 31].map((ahead) =>
			flat([on(ahead - 1.3, 4.6), on(ahead + 1.3, 4.6), on(ahead, 9)], "w"),
		),
		ball(...on(33, -1.6), 1.2, 1, "o"),
		limb([on(-2, 7), on(8, 7.4)], 1.6, 1.4, "d"),
	);
	figure.draw(
		limb([on(29, 5), on(33, 13), on(28, 21 + wave), on(20, 25 + wave)], 1.5, 0.7, "de"),
		limb([on(23, 6), on(25, 13), on(19, 19 - wave)], 1.4, 0.7, "de"),
	);
	figure.mark(...eyeOf(turned(on(8, -3), pitch + 4), moment, 1));
}

/** It from the side: its tail, two arches and the neck that rises over the last of them. */
function drawSide(figure: LargeFigure, moment: Moment): void {
	let { frame, isHurt, isTired, step } = moment;
	let { drawn, struck } = effortOf(moment);
	let swell = step * 3 + (frame % 2) * 1.4;
	let low = isTired ? 12 : 0;
	drawFluke(figure, at(-78, 3), 26 + swell - low, -5 - struck * 6, frame);
	drawArch(figure, { from: -66, to: -34, up: 27 - swell - low, thick: 8.4 }, moment, 3);
	drawArch(figure, { from: -30, to: 14, up: 38 + swell - low, thick: 11 }, moment);
	let base = at(32, 0);
	let head = poised(at(46, 72 + swell * 0.4), at(24, 84), at(56, 42), moment);
	if (isTired) head = at(50, 34);
	if (isHurt) head = at(38, 74);
	let line = lineOf([
		base,
		poised(at(22, 26), at(38, 30), at(32, 22), moment),
		poised(at(24, 54 - low * 1.6), at(26, 60), at(40, 36), moment),
		head,
	]);
	drawFoam(figure, base, 21, frame);
	figure.draw(
		...alongOf(line, 1, (on, share, long) =>
			sail(on, long * 0.6, 11 + 9 * openOf(moment) * (1 - share * 0.4), moment.phase > 0),
		),
		...lengthOf(line, (share) => 12.4 - share * 4.6, "abc"),
		...platesOf(line, { aside: 5, thick: (share) => 5 - share * 2, way: 1 }, ["d", "e"]),
	);
	drawEdge(figure, base, 14, frame);
	if (drawn > 0) figure.mark(ball(line[3]![0] + 4, line[3]![1], 4 * drawn, 4 * drawn, "y"));
	figure.head([head[0] - 4, head[1] + 6], () => drawSideHead(figure, head, moment));
}

/** Its head from the front: a broad flat snout between two fans of fins. */
function drawFrontHead(figure: LargeFigure, [x, y]: Point, moment: Moment): void {
	let { gape } = jawsOf(moment);
	let open = openOf(moment);
	let wave = moment.frame % 2 === 0 ? 2 : -1;
	let lit = moment.phase > 0 ? "d" : "f";
	for (let side of [-1, 1]) {
		figure.draw(
			flat(
				[
					[x + side * 5, y - 7],
					[x + side * 15 * open, y - 21 * open],
					[x + side * 17 * open, y - 10],
					[x + side * 28 * open, y - 9 * open],
					[x + side * 21 * open, y],
					[x + side * 26 * open, y + 8],
					[x + side * 8, y + 7],
				],
				"e",
			),
			...(
				[
					[15, -21],
					[28, -9],
					[26, 8],
				] as const
			).map(([across, down]) =>
				limb(
					[
						[x + side * 7, y + down * 0.2],
						[x + side * across * open * 0.95, y + down * open * 0.95],
					],
					1.3,
					0.7,
					lit,
				),
			),
		);
	}
	figure.draw(
		ball(x, y + 9 + gape * 0.8, 9.4, 4 + gape * 0.34, "bc"),
		...(gape > 0 ? [ball(x, y + 8 + gape * 0.6, 7.4, 2 + gape * 0.5, "r")] : []),
	);
	figure.draw(ball(x, y - 1, 12.4, 10, "abc"), ball(x, y + 6.4, 10.4, 6, "abc"));
	figure.mark(
		...[-7, -3.6, 3.6, 7].map((across) =>
			flat(
				[
					[x + across - 1.4, y + 10],
					[x + across + 1.4, y + 10],
					[x + across, y + 15],
				],
				"w",
			),
		),
		ball(x - 3, y + 5, 1.1, 0.9, "o"),
		ball(x + 3, y + 5, 1.1, 0.9, "o"),
	);
	for (let side of [-1, 1]) {
		figure.draw(
			limb(
				[
					[x + side * 9, y + 9],
					[x + side * 15, y + 15],
					[x + side * 14, y + 24 + wave * side],
				],
				1.5,
				0.7,
				"de",
			),
		);
		figure.mark(...eyeOf(turned([x + side * 6.6, y - 2.4], -10, -side), moment, 0.9));
	}
}

/** It from the front or from behind: an arch on each side of the neck, and the tail beyond them. */
function drawFacing(figure: LargeFigure, moment: Moment): void {
	let { frame, isTired, step, view } = moment;
	let isBack = view === "up";
	let swell = step * 3 + (frame % 2) * 1.4;
	let low = isTired ? 12 : 0;
	let head = poised(at(0, 70), at(0, 80), at(0, isBack ? 80 : 40), moment);
	if (isTired) head = at(0, 42);
	if (moment.isHurt) head = at(-3, 68);
	let base = at(0, isBack ? 8 : 2);
	let line = lineOf([
		base,
		at(4, (CANVAS.feet[1] - head[1]) * 0.36),
		at(-2, (CANVAS.feet[1] - head[1]) * 0.7),
		head,
	]);
	let neck = (): void => {
		drawFoam(figure, base, 22, frame);
		figure.draw(...lengthOf(line, (share) => 14 - share * 5, "abc"));
		if (isBack)
			figure.draw(
				...alongOf(line, 1, (on, _, long) => [
					flat(
						[on(-long * 0.3, -4), on(-long * 0.34, 0), on(-long * 0.3, 4), on(long * 0.5, 0)],
						"e",
					),
					limb([on(-long * 0.3, 0), on(long * 0.4, 0)], 1.1, 0.7, moment.phase > 0 ? "d" : "f"),
				]),
			);
		else
			figure.mark(
				...lengthOf(line, (share) => 8.4 - share * 3.4, "d"),
				...alongOf(line, 1, (on, share) => [
					limb([on(0, -7 + share * 3), on(0, 7 - share * 3)], 0.7, 0.7, "e"),
				]),
			);
		drawEdge(figure, base, 15, frame);
	};
	drawFluke(figure, at(74, 14), 26 - swell - low, 5, frame);
	if (isBack) figure.head([head[0], head[1] + 6], () => drawBackHead(figure, head, moment));
	if (isBack) neck();
	drawArch(
		figure,
		{ from: -70, to: -30, up: 32 + swell - low, thick: 9.4 },
		moment,
		isBack ? 3 : 8,
	);
	drawArch(figure, { from: 26, to: 62, up: 26 - swell - low, thick: 8.8 }, moment, isBack ? 3 : 8);
	if (!isBack) {
		neck();
		figure.head([head[0], head[1] + 6], () => drawFrontHead(figure, head, moment));
	}
}

/** Its head from behind, with the crest spread over it. */
function drawBackHead(figure: LargeFigure, [x, y]: Point, moment: Moment): void {
	let open = openOf(moment);
	if (moment.thrust > 0)
		figure.draw(
			limb(
				[
					[x, y - 4],
					[x, y - 12 - moment.thrust * 5],
				],
				9,
				6,
				"ab",
			),
		);
	for (let side of [-1, 1])
		figure.draw(
			flat(
				[
					[x + side * 5, y - 7],
					[x + side * 15 * open, y - 21 * open],
					[x + side * 17 * open, y - 10],
					[x + side * 28 * open, y - 9 * open],
					[x + side * 21 * open, y],
					[x + side * 26 * open, y + 8],
					[x + side * 8, y + 7],
				],
				side < 0 ? "e" : "f",
			),
		);
	figure.draw(ball(x, y, 12.4, 10.4, "abc"));
	figure.draw(
		flat(
			[
				[x - 3, y + 8],
				[x, y - 17 * open],
				[x + 3, y + 8],
			],
			"e",
		),
	);
}

/** It at rest: its arches gone and its long head laid on the water. */
function drawFallen(figure: LargeFigure, moment: Moment): void {
	let still: Moment = { ...moment, isHurt: false, isTired: true, thrust: 0 };
	drawArch(figure, { from: -72, to: -40, up: 9, thick: 8 }, still, 2);
	drawArch(figure, { from: -30, to: 8, up: 13, thick: 10 }, still);
	drawFoam(figure, at(34, 0), 32, 0);
	figure.draw(
		...lengthOf(lineOf([at(14, 2), at(28, 11), at(42, 10)]), (share) => 11 - share * 2, "abc"),
	);
	figure.head(at(38, 8), () => drawSideHead(figure, at(46, 11), still));
	drawEdge(figure, at(34, -3), 26, 1);
}

/** Draws it in a moment. */
function drawLeviathan(moment: Moment): Figure {
	let own = figure();
	if (moment.pose === "fall" && moment.frame === 1) drawFallen(own, moment);
	else if (moment.view === "side") drawSide(own, moment);
	else drawFacing(own, moment);
	return own;
}

/** The drawing of Leviathan. */
export const leviathan: CreatureDrawing = {
	...size,
	shadow: 0,
	rest: null,
	extras: HEAVY,
	draw: drawLeviathan,
	palettes: ownCoatsOf({
		a: "#4c90e8",
		b: "#2454b0",
		c: "#182c6c",
		d: "#d4f8e8",
		e: "#38c0b8",
		f: "#1c7080",
		r: "#7c2850",
		u: "#d8f4ff",
		w: "#ffffff",
		x: "#ffe060",
		y: "#a0fff0",
		B: "#3884c8",
	}),
};
