/**
 * Typhon, the giant under the volcano: it walks on its fists with the mountain that was put over it still on its back.
 * The crater smokes, and pours more fire the longer the fight lasts.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { CreatureDrawing, Moment } from "../creature";
import type { Figure, Point, Shape } from "../figure";
import type { LargeFigure } from "../large-figure";

import { HEAVY, ownCoatsOf } from "../creature";
import { ball, choose, flat, limb, shaped } from "../figure";

import {
	alongOf,
	canvasOf,
	effortOf,
	endOf,
	eyeOf,
	jawsOf,
	lengthOf,
	lineOf,
	poised,
	turned,
} from "./great";

const CANVAS = { width: 176, height: 141, feet: [86, 131], scale: 1.2 } as const;
const { figure, size } = canvasOf(CANVAS);

/** A place by how far it is from the feet: ahead of them, and over the floor. */
function at(across: number, up: number): Point {
	return [CANVAS.feet[0] + across, CANVAS.feet[1] - up];
}

/** The fire over the crater, as tall as the fight has made it. */
function drawPlume(figure: LargeFigure, [x, y]: Point, moment: Moment): void {
	let { drawn, struck } = effortOf(moment);
	let sway = moment.frame % 2 === 0 ? 1.4 : -1.4;
	let tall = choose(6 + moment.phase * 5 + drawn * 7 + struck * 3, [moment.isTired, 2]);
	let tongue = (across: number, high: number, wide: number, key: string) =>
		flat(
			[
				[x + across - wide, y + 2],
				[x + across - wide * 0.7 + sway * 0.4, y - high * 0.5],
				[x + across + sway * 1.6, y - high],
				[x + across + wide * 0.8, y - high * 0.4],
				[x + across + wide, y + 2],
			],
			key,
		);
	figure.draw(
		tongue(-5, tall * 0.8, 4, "f"),
		tongue(5, tall * 0.7, 4, "f"),
		tongue(0, tall * 1.2, 6, "e"),
	);
	figure.mark(tongue(0, tall * 0.7, 3.4, "d"));
}

/** The mountain on its back: a cone of dark rock with a crater, cracked by the fire that runs down it. */
function drawMountain(
	figure: LargeFigure,
	{ foot, top, wide }: { top: Point; foot: number; wide: readonly [number, number] },
	moment: Moment,
): void {
	let [x, y] = top;
	let [left, right] = [x - wide[0], x + wide[1]];
	let middle = (y + foot) / 2;
	drawPlume(figure, [x, y + 1], moment);
	figure.draw(
		flat(
			[
				[x - 10, y],
				[x - 5, y + 3],
				[x + 4, y + 3],
				[x + 10, y],
				[x + wide[1] * 0.5, middle - 4],
				[x + wide[1] * 0.62, middle + 4],
				[right, foot],
				[left, foot],
				[x - wide[0] * 0.66, middle + 2],
				[x - wide[0] * 0.56, middle - 6],
			],
			"k",
		),
		flat(
			[
				[x + 3, y + 3],
				[x + 10, y],
				[x + wide[1] * 0.5, middle - 4],
				[x + wide[1] * 0.62, middle + 4],
				[right, foot],
				[x + wide[1] * 0.4, foot],
				[x + 7, middle + 3],
			],
			"K",
		),
		flat(
			[
				[x - 10, y],
				[x - 6, y + 3],
				[x - wide[0] * 0.38, middle],
				[x - wide[0] * 0.56, middle - 6],
			],
			"l",
		),
	);
	let hot = moment.phase === 0 ? "e" : "d";
	let runs: ReadonlyArray<ReadonlyArray<Point>> = [
		[
			[x - 2, y + 3],
			[x - 5, middle - 5],
			[x - 1, middle + 1],
			[x - 8, foot - 3],
		],
		[
			[x + 4, y + 3],
			[x + 9, middle - 3],
			[x + 7, middle + 6],
		],
		[
			[x - 7, middle + 3],
			[x - wide[0] * 0.52, middle + 8],
			[x - wide[0] * 0.6, foot - 2],
		],
	];
	for (let run of runs.slice(0, moment.isTired ? 1 : 2 + moment.phase))
		figure.mark(limb(run, 2.4, 1.1, "f"), limb(run, 1.2, 0.5, hot));
	figure.mark(ball(x, y + 1.6, 7, 1.6, hot));
}

/**
 * The mountain from the side, over the skin it grows out of: its slopes go down to the back without a step, and its
 * foot ends in tongues of rock with the same light and shadow as the slopes over them.
 */
function drawSlopes(
	figure: LargeFigure,
	{ left, right, top: [x, y] }: Record<"left" | "right" | "top", Point>,
	moment: Moment,
): void {
	/** A place of the foot, by how far it is from the left of it and how far the rock goes under that line. */
	let foot = (share: number, under: number): Point => [
		left[0] + (right[0] - left[0]) * share,
		left[1] + (right[1] - left[1]) * share + under,
	];
	/** A place of a slope, by how far down it is. */
	let down = (from: Point, to: Point, share: number, out = 0): Point => [
		from[0] + (to[0] - from[0]) * share + out,
		from[1] + (to[1] - from[1]) * share,
	];
	let [near, far]: [Point, Point] = [
		[x - 9, y],
		[x + 9, y],
	];
	let [lit, dark]: [Point, Point] = [
		[x - 5, y + 3],
		[x + 3, y + 3],
	];
	drawPlume(figure, [x, y + 1], moment);
	figure.draw(
		flat(
			[
				near,
				lit,
				dark,
				far,
				down(far, right, 0.45, -1.4),
				down(far, right, 0.55, 0.6),
				right,
				foot(0.92, 7),
				foot(0.82, 2),
				foot(0.68, 11),
				foot(0.54, 3),
				foot(0.42, 9),
				foot(0.3, 2),
				foot(0.16, 8),
				left,
				down(near, left, 0.62, -0.8),
				down(near, left, 0.52, 1.4),
			],
			"k",
		),
		flat(
			[
				dark,
				far,
				down(far, right, 0.45, -1.4),
				down(far, right, 0.55, 0.6),
				right,
				foot(0.92, 7),
				foot(0.82, 2),
				foot(0.68, 11),
				foot(0.6, 6),
				down(dark, foot(0.6, 0), 0.6, 2.4),
			],
			"K",
		),
		flat(
			[
				near,
				lit,
				down(lit, foot(0.24, 0), 0.5, -1.6),
				foot(0.24, 0),
				foot(0.16, 8),
				left,
				down(near, left, 0.62, -0.8),
				down(near, left, 0.52, 1.4),
			],
			"l",
		),
	);
	let hot = moment.phase === 0 ? "e" : "d";
	let runs: ReadonlyArray<ReadonlyArray<Point>> = [
		[
			[x - 1, y + 3],
			down([x - 1, y], foot(0.42, 0), 0.4, -2),
			down([x - 1, y], foot(0.42, 0), 0.62, 2),
			foot(0.42, 0),
		],
		[
			[x + 4, y + 3],
			down([x + 4, y], foot(0.7, 0), 0.4, 2),
			down([x + 4, y], foot(0.7, 0), 0.66, -1),
		],
		[down([x - 2, y], foot(0.34, 0), 0.6), down([x - 3, y], foot(0.24, 0), 0.76), foot(0.22, 0)],
	];
	for (let run of runs.slice(0, moment.isTired ? 1 : 2 + moment.phase))
		figure.mark(limb(run, 2.2, 1.1, "f"), limb(run, 1.1, 0.5, hot));
	figure.mark(ball(x, y + 1.6, 7, 1.6, hot));
}

/** Scales on the skin of a limb between two joints, in two rows. */
function scalesOn([x, y]: Point, [toX, toY]: Point, wide: number): Shape[] {
	let long = Math.hypot(toX - x, toY - y) || 1;
	let across: Point = [(-(toY - y) / long) * wide, ((toX - x) / long) * wide];
	return [0.24, 0.42, 0.6, 0.78].map((share, index) => {
		let side = index % 2 === 0 ? 0.5 : -0.4;
		return scaleAt([
			x + (toX - x) * share + across[0] * side,
			y + (toY - y) * share + across[1] * side,
		]);
	});
}

/** One scale. */
function scaleAt([x, y]: Point): Shape {
	return limb(
		[
			[x - 3, y - 1.6],
			[x, y + 1.4],
			[x + 3, y - 1.6],
		],
		0.9,
		0.9,
		"c",
	);
}

/** Tongues of rock that go from the foot of the mountain into the skin, so both are one body. */
function drawRoots(figure: LargeFigure, feet: ReadonlyArray<Point>): void {
	figure.draw(
		...feet.map(([x, y], index) => {
			let long = index % 2 === 0 ? 10 : 15;
			return flat(
				[
					[x - 9, y - 6],
					[x + 9, y - 6],
					[x + 6, y + long * 0.3],
					[x + 2, y + long * 0.4],
					[x, y + long],
					[x - 4, y + long * 0.45],
				],
				index * 2 < feet.length ? "k" : "K",
			);
		}),
	);
	figure.mark(
		...feet.map(([x, y], index) =>
			flat(
				[
					[x - 9.4, y - 10],
					[x + 9.4, y - 10],
					[x + 7.4, y - 1],
					[x - 7.4, y - 1],
				],
				index * 2 < feet.length ? "k" : "K",
			),
		),
	);
}

/** An arm as thick as a tree, from its shoulder to a fist of black rock with cracks of fire. */
function drawArm(
	figure: LargeFigure,
	[shoulder, elbow, fist]: readonly [Point, Point, Point],
	tones: string,
	isLit: boolean,
): void {
	figure.draw(
		shaped([shoulder, elbow, [fist[0], fist[1] - 9]], [13, 9.4, 8], tones),
		ball(fist[0], fist[1] - 9, 12.4, 10, "lkK"),
	);
	figure.mark(...scalesOn(shoulder, elbow, 9), ...scalesOn(elbow, [fist[0], fist[1] - 12], 7));
	figure.mark(
		...[-6, 0, 6].map((across) =>
			limb(
				[
					[fist[0] + across, fist[1] - 5],
					[fist[0] + across * 1.05, fist[1] - 0.6],
				],
				0.7,
				0.7,
				"o",
			),
		),
	);
	if (isLit)
		figure.mark(
			limb(
				[
					[fist[0] - 8, fist[1] - 9],
					[fist[0] - 2, fist[1] - 11],
					[fist[0] + 3, fist[1] - 8],
					[fist[0] + 8, fist[1] - 10],
				],
				0.9,
				0.9,
				"e",
			),
		);
}

/** One of its short hind legs, with a broad foot. */
function drawLeg(figure: LargeFigure, hip: Point, [x, y]: Point, tones: string): void {
	figure.draw(
		shaped([hip, [(hip[0] + x) / 2 + 2, (hip[1] + y) / 2], [x, y - 4]], [12, 9, 6.6], tones),
	);
	figure.draw(ball(x + 2, y - 3.4, 9.6, 4.4, tones));
	figure.mark(...[-4, 2, 8].map((across) => ball(x + across, y - 1.2, 1.9, 1.7, "i")));
}

/** Its tail, thick and short, which ends in a mace of rock, with its spikes on one side of it or on the other. */
function drawTail(figure: LargeFigure, places: ReadonlyArray<Point>, over: -1 | 1): void {
	let line = lineOf(places);
	let on = endOf(line);
	figure.draw(
		...alongOf(line, 1, (on, share, long) => [
			flat(
				[
					on(-long * 0.4, (6 - share * 4) * over),
					on(-long * 0.6, (17 - share * 6) * over),
					on(long * 0.4, 5 * over),
				],
				"k",
			),
		]),
	);
	figure.draw(...lengthOf(line, (share) => 11 - share * 6, "abc"));
	figure.draw(
		flat([on(-5, 0), on(-2, 10), on(2, 5)], "K"),
		flat([on(-5, 0), on(-2, -10), on(2, -5)], "K"),
		flat([on(2, 5), on(14, 0), on(2, -5)], "k"),
		ball(...on(1, 0), 7, 6.4, "lkK"),
	);
}

/** Its head from the side: a long snout, a beard of fire, a frill of spikes and two horns that sweep back. */
function drawSideHead(figure: LargeFigure, place: Point, moment: Moment): void {
	let { gape, pitch } = jawsOf(moment);
	let on = turned(place, pitch);
	let sway = moment.frame % 2;
	let horn = (ahead: number, tones: string) =>
		limb(
			[on(ahead, -7), on(ahead - 8, -16), on(ahead - 18, -20), on(ahead - 27, -19)],
			4.6,
			1,
			tones,
		);
	figure.draw(horn(5, "I"));
	figure.draw(
		...[2, 8, 14, 20].map((ahead, index) =>
			flat(
				[
					on(ahead - 3, 8 + gape * 0.6),
					on(ahead - 5 - sway, 18 + gape * 0.7 - Math.abs(index - 1) * 1.8),
					on(ahead + 4, 9 + gape * 0.8),
				],
				index % 2 === 0 ? "f" : "e",
			),
		),
		flat(
			[on(-6, -4), on(-21, -5), on(-12, 1), on(-22, 7), on(-10, 7), on(-14, 15), on(-1, 9)],
			"c",
		),
	);
	figure.draw(
		limb([on(-2, 5), on(11, 8 + gape * 0.7), on(27, 6 + gape)], 5.6, 3.6, "bc"),
		...(gape > 0
			? [
					flat([on(3, 3), on(30, 3), on(27, 5 + gape * 0.86), on(7, 7 + gape * 0.6)], "r"),
					ball(...on(13, 5 + gape * 0.36), 4.4, 1 + gape * 0.24, moment.thrust > 0 ? "d" : "r"),
				]
			: []),
	);
	figure.mark(
		...[15, 21, 26].map((ahead) =>
			flat([on(ahead - 1.8, 5 + gape), on(ahead + 1.8, 5 + gape), on(ahead, gape)], "w"),
		),
	);
	figure.draw(
		ball(...on(0, -1), 12, 10.4, "abc"),
		limb([on(6, -0.4), on(18, 1), on(28, 1)], 7.4, 4.8, "abc"),
	);
	figure.draw(
		limb([on(2, -8), on(14, -4.6)], 3, 2.4, "lk"),
		flat([on(24, -3), on(27, -8), on(30, -2)], "k"),
	);
	figure.mark(
		ball(...on(30, -0.6), 1.3, 1.1, "o"),
		...[12, 19, 25].map((ahead) =>
			flat([on(ahead - 1.6, 5), on(ahead + 1.6, 5), on(ahead, 9.4)], "w"),
		),
		scaleAt(on(-5, 1)),
		scaleAt(on(1, 5)),
		scaleAt(on(17, -1.4)),
		...eyeOf(turned(on(8, -2), pitch + 8), moment, 0.9),
	);
	figure.draw(horn(-3, "iI"));
}

/** It from the side: fists ahead, the mountain on its shoulders and short legs behind. */
function drawSide(figure: LargeFigure, moment: Moment): void {
	let { isHurt, isTired, sink, step } = moment;
	let { drawn, struck } = effortOf(moment);
	let low = sink + (isTired ? 5 : 0) - drawn * 5;
	let push = struck * 5 - drawn * 4 - (isHurt ? 3 : 0);
	let put = (across: number, up: number): Point => at(across + push, up - low);
	let far = poised(at(32 + step * 5, 2), at(40, 92), at(50, 1), moment);
	let near = poised(at(16 - step * 5, -1), at(-24, 96), at(38, -2), moment);
	let elbow = (fist: Point, out: number): Point =>
		poised([fist[0] - 3 + out, fist[1] - 26], put(8 + out * 5, 76), put(34, 30), moment);
	drawTail(
		figure,
		[
			put(-32, 24),
			at(-48, 13),
			at(-60, 12 + struck * 4),
			at(-67, 24 + step * 2 - (isTired ? 12 : 0)),
		],
		-1,
	);
	drawLeg(figure, put(-22, 24), at(-14 + step * 4, 2), "bc");
	drawArm(figure, [put(22, 52), elbow(far, 4), far], "bc", moment.phase > 0);
	figure.draw(
		ball(...put(-20, 30), 21, 18, "abc"),
		ball(...put(-7, 38), 27, 18, "abc"),
		ball(...put(8, 40), 25, 22, "abc"),
	);
	drawSlopes(figure, { top: put(-3, 98), left: put(-26, 47), right: put(17, 57) }, moment);
	figure.mark(
		...[
			[-34, 32],
			[-24, 30],
			[-29, 24],
			[-4, 34],
			[4, 28],
		].map(([across, up]) => scaleAt(put(across!, up!))),
	);
	figure.mark(
		limb([put(12, 20), put(18, 28), put(12, 34), put(20, 42)], 1.6, 0.8, "f"),
		limb([put(12, 20), put(18, 28), put(12, 34), put(20, 42)], 0.7, 0.4, "d"),
		limb([put(-10, 16), put(-6, 24), put(-13, 30)], 1.4, 0.7, "f"),
	);
	drawLeg(figure, put(-28, 24), at(-30 - step * 4, -1), "abc");
	let head = poised(put(38, 56), put(26, 66), put(44, 58), moment);
	let still: Point = isTired ? put(42, 36) : head;
	figure.draw(shaped([put(14, 50), still], [16, 10], "abc"));
	figure.head([still[0] - 6, still[1] + 6], () => drawSideHead(figure, still, moment));
	drawArm(figure, [put(6, 50), elbow(near, -4), near], "abc", moment.phase > 0);
}

/** Its head from the front, between horns that curl up beside it. */
function drawFrontHead(figure: LargeFigure, [x, y]: Point, moment: Moment): void {
	let { gape } = jawsOf(moment);
	let sway = moment.frame % 2;
	for (let side of [-1, 1])
		figure.draw(
			limb(
				[
					[x + side * 8, y - 7],
					[x + side * 16, y - 14],
					[x + side * 21, y - 25],
					[x + side * 18, y - 36],
				],
				5.4,
				1,
				side < 0 ? "iI" : "I",
			),
		);
	for (let side of [-1, 1])
		figure.draw(
			flat(
				[
					[x + side * 8, y - 5],
					[x + side * 23, y - 6],
					[x + side * 16, y],
					[x + side * 23, y + 7],
					[x + side * 9, y + 8],
				],
				"c",
			),
		);
	figure.draw(
		...[-8, -4, 0, 4, 8].map((across, index) =>
			flat(
				[
					[x + across - 4, y + 12 + gape * 0.6],
					[x + across + sway, y + 27 + gape * 0.7 - Math.abs(across) * 0.8],
					[x + across + 4, y + 12 + gape * 0.6],
				],
				index % 2 === 0 ? "f" : "e",
			),
		),
	);
	figure.draw(
		ball(x, y + 12 + gape * 0.7, 9.6, 5 + gape * 0.3, "bc"),
		...(gape > 0
			? [
					ball(x, y + 10 + gape * 0.5, 7.4, 3 + gape * 0.4, "r"),
					ball(x, y + 11 + gape * 0.5, 4.6, 1 + gape * 0.3, moment.thrust > 0 ? "d" : "r"),
				]
			: []),
	);
	figure.mark(
		...[-1, 1].map((side) =>
			flat(
				[
					[x + side * 5 - 2, y + 13 + gape * 0.8],
					[x + side * 5 + 2, y + 13 + gape * 0.8],
					[x + side * 6, y + 6 + gape * 0.8],
				],
				"w",
			),
		),
	);
	figure.draw(
		ball(x, y - 2, 12.6, 10.4, "abc"),
		limb(
			[
				[x, y],
				[x, y + 7],
			],
			8,
			7.4,
			"abc",
		),
	);
	figure.mark(
		ball(x - 3.4, y + 8, 1.4, 1.1, "o"),
		ball(x + 3.4, y + 8, 1.4, 1.1, "o"),
		scaleAt([x, y - 7]),
		scaleAt([x, y + 0.6]),
	);
	for (let side of [-1, 1]) {
		figure.draw(
			limb(
				[
					[x + side * 1.6, y - 4],
					[x + side * 11, y - 8.6],
				],
				2.6,
				3,
				"lk",
			),
		);
		figure.mark(...eyeOf(turned([x + side * 6.4, y - 2], -14, -side), moment, 0.9));
	}
}

/** The breadth of its chest from the front or from behind, with the fire that shows through. */
function drawBreadth(figure: LargeFigure, put: Place2, moment: Moment): void {
	figure.draw(ball(...put(0, 24), 25, 17, "abc"), ball(...put(0, 42), 32, 19, "abc"));
	figure.mark(
		...[-1, 1].flatMap((side) => [
			scaleAt(put(side * 20, 22)),
			scaleAt(put(side * 21, 32)),
			scaleAt(put(side * 14, 40)),
		]),
	);
	if (moment.view === "up") return;
	let hot = moment.phase === 0 ? "e" : "d";
	for (let side of [-1, 1])
		figure.mark(
			limb(
				[put(side * 3, 14), put(side * 10, 22), put(side * 5, 28), put(side * 15, 34)],
				1.8,
				1,
				"f",
			),
			limb(
				[put(side * 3, 14), put(side * 10, 22), put(side * 5, 28), put(side * 15, 34)],
				0.8,
				0.5,
				hot,
			),
		);
}

/** A place told from the middle of the feet. */
type Place2 = (across: number, up: number) => Point;

/** It from the front or from behind, with a fist on each side and the mountain over its shoulders. */
function drawFacing(figure: LargeFigure, moment: Moment): void {
	let { isTired, sink, step, view } = moment;
	let { drawn, struck } = effortOf(moment);
	let isBack = view === "up";
	let low = sink + (isTired ? 5 : 0) - drawn * 4;
	let put: Place2 = (across, up) => at(across, up - low);
	let arm = (side: number): void => {
		let lifted = Math.max(0, step * side) * 4;
		let fist = poised(
			at(side * 40, 2 + lifted),
			at(side * 38, 88),
			at(side * 22, isBack ? 16 : -4),
			moment,
		);
		let bend = poised(at(side * 47, 28), put(side * 47, 60), at(side * 40, 28), moment);
		drawArm(figure, [put(side * 28, 50), bend, fist], side < 0 ? "abc" : "bc", moment.phase > 0);
	};
	let mountain = (): void =>
		drawMountain(
			figure,
			{ top: put(0, 98), foot: put(0, isBack ? 32 : 42)[1], wide: isBack ? [32, 32] : [34, 34] },
			moment,
		);
	let head = poised(put(0, 56), put(0, 66), put(0, 48), moment);
	let still: Point = isTired ? put(0, 42) : head;
	if (isBack) {
		if (struck > 0) for (let side of [-1, 1]) arm(side);
		figure.head([still[0], still[1] + 6], () => {
			for (let side of [-1, 1])
				figure.draw(
					limb(
						[
							[still[0] + side * 12, still[1] - 12],
							[still[0] + side * 25, still[1] - 20],
							[still[0] + side * 28, still[1] - 42],
						],
						5,
						1,
						side < 0 ? "iI" : "I",
					),
				);
			figure.draw(ball(still[0], still[1] - 10, 15, 12, "abc"));
		});
	} else mountain();
	for (let side of [-1, 1])
		drawLeg(figure, put(side * 15, 18), at(side * 17 - 2, isBack ? 4 : 5), side < 0 ? "abc" : "bc");
	drawBreadth(figure, put, moment);
	if (isBack) {
		mountain();
		drawRoots(figure, [put(-25, 34), put(-13, 32), put(0, 32), put(13, 32), put(25, 34)]);
		drawTail(figure, [put(0, 22), put(4 + step, 10), at(18, 3), at(30 + struck * 5, 8 + step)], 1);
	}
	if (!isBack || struck === 0) for (let side of [-1, 1]) arm(side);
	if (!isBack) figure.head([still[0], still[1] + 6], () => drawFrontHead(figure, still, moment));
}

/** It on the floor: the mountain is what stays, gone cold, over arms that no longer hold it. */
function drawFallen(figure: LargeFigure, moment: Moment): void {
	let still: Moment = { ...moment, isHurt: false, isTired: true, phase: 0, thrust: 0 };
	drawTail(figure, [at(-26, 12), at(-44, 8), at(-56, 8), at(-66, 6)], -1);
	figure.draw(ball(...at(-16, 13), 24, 14, "abc"), ball(...at(12, 15), 22, 15, "abc"));
	drawSlopes(figure, { top: at(-5, 68), left: at(-28, 21), right: at(15, 26) }, still);
	drawArm(figure, [at(4, 16), at(-6, 6), at(-20, -3)], "abc", false);
	figure.head(at(28, 10), () => drawSideHead(figure, at(35, 13), still));
	drawArm(figure, [at(20, 14), at(30, 2), at(48, -4)], "abc", false);
}

/** Draws it in a moment. */
function drawTyphon(moment: Moment): Figure {
	let own = figure();
	if (moment.pose === "fall" && moment.frame === 1) drawFallen(own, moment);
	else if (moment.view === "side") drawSide(own, moment);
	else drawFacing(own, moment);
	return own;
}

/** The drawing of Typhon. */
export const typhon: CreatureDrawing = {
	...size,
	shadow: 5,
	rest: null,
	extras: HEAVY,
	draw: drawTyphon,
	palettes: ownCoatsOf({
		a: "#e86048",
		b: "#b02c38",
		c: "#661830",
		d: "#fff0a0",
		e: "#ffb03c",
		f: "#e85c24",
		i: "#fff0d0",
		I: "#bc9880",
		k: "#54485c",
		K: "#342c40",
		l: "#7c6c7c",
		r: "#6c1828",
		w: "#ffffff",
		x: "#ffe860",
	}),
};
