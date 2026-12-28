/**
 * The Giant Rat: an old brute with a hump, a torn ear and long yellow teeth, whose pale mane runs along its back. It
 * rears up with the mane on end before it throws its jaws forward.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Moment } from "../../creatures/creature";
import type { Point } from "../../creatures/figure";
import type { StyleCreature } from "../look";

import { coatsOf } from "../../creatures/creature";
import { ball, curve, Figure, flat, limb, pixels, reach, shaped } from "../../creatures/figure";

/** The size of its drawing, its middle and the line of its feet. */
const SIZE = { width: 76, height: 60 } as const;
const MIDDLE = 38;
const FLOOR = 54;

/** How far it has reared up and how far its bite has gone, each from 0 to 1. */
function effortOf({ isHurt, thrust }: Moment): { rear: number; bite: number } {
	return { rear: isHurt ? 0 : Math.max(0, -thrust), bite: Math.max(0, thrust) };
}

/** Its bald tail, as thick as a leg at its root. */
function drawTail(figure: Figure, places: ReadonlyArray<Point>): void {
	figure.draw(limb(curve(places), 5, 1, "tTu"));
}

/** The mane along a line of its back: broad points that lie back at rest and stand on end as it rears. */
function drawMane(figure: Figure, places: ReadonlyArray<Point>, [across, up]: Point): void {
	let line = curve(places);
	let edge = line.map(([x, y], index): Point =>
		index % 2 === 0 ? [x, y - up * 0.3] : [x + across, y - up],
	);
	figure.draw(flat([...edge, ...[...line].reverse().map(([x, y]): Point => [x, y + 4])], "d"));
}

/** An ear, round and pink inside; the one that was torn has a piece missing from its edge. */
function drawEar(
	figure: Figure,
	[x, y]: Point,
	way: number,
	isTorn: boolean,
	isInside: boolean,
): void {
	let at = (across: number, up: number): Point => [x + across * way, y - up];
	let top = isTorn ? [at(-1.4, 5.4), at(0.4, 0.6), at(3.4, 4.4)] : [at(-2.4, 5.4), at(2.4, 5.4)];
	figure.draw(flat([at(-4, -5), at(-5.4, 2), ...top, at(5.6, 1.4), at(3.6, -4)], "b"));
	if (isInside)
		figure.mark(isTorn ? ball(x - way * 1.6, y + 0.6, 2, 2.6, "t") : ball(x, y, 2.9, 3, "t"));
}

/** A long bare foot from the side, flat from the heel to its two toes. */
function drawFoot(figure: Figure, [x, y]: Point): void {
	figure.draw(
		flat(
			[
				[x - 3.6, y - 1.4],
				[x + 1.4, y - 2],
				[x + 6.4, y + 0.6],
				[x + 7, y + 2.8],
				[x - 4, y + 2.8],
			],
			"T",
		),
		flat(
			[
				[x - 3.6, y - 1.4],
				[x + 1.4, y - 2],
				[x + 6.4, y + 0.6],
				[x - 3, y + 0.8],
			],
			"t",
		),
	);
	figure.mark(
		limb(
			[
				[x + 3.4, y + 1.2],
				[x + 3.4, y + 2.4],
			],
			0.6,
			0.6,
			"u",
		),
	);
}

/** A bare foot or hand from the front, with three toes spread; raised, they point up. */
function drawToes(figure: Figure, [x, y]: Point, isRaised = false): void {
	let way = isRaised ? -1 : 1;
	let at = (across: number, down: number): Point => [x + across, y + down * way];
	figure.draw(
		flat(
			[
				at(-2, -2.6),
				at(2, -2.6),
				at(5.6, 1),
				at(5, 3.4),
				at(2.4, 1.6),
				at(0, 4),
				at(-2.4, 1.6),
				at(-5, 3.4),
				at(-5.6, 1),
			],
			"t",
		),
	);
	figure.mark(ball(x, y - way * 0.4, 1.6, 1, "T"));
}

/** A leg from the side: hind ones with a great haunch and a hock behind, fore ones with a thin forearm. */
function drawLeg(figure: Figure, hip: Point, foot: Point, tones: string, isHind: boolean): void {
	let middle: Point = [(hip[0] + foot[0]) / 2, (hip[1] + foot[1]) / 2];
	let joints: Point[] = isHind
		? [hip, [middle[0] + 3, middle[1]], [foot[0] - 3.4, foot[1] - 3], foot]
		: [hip, [middle[0] - 2.6, middle[1] + 1], [foot[0], foot[1] - 0.6]];
	figure.draw(shaped(joints, isHind ? [7, 4, 2, 1.8] : [5.4, 2.8, 1.7], tones));
	drawFoot(figure, foot);
}

/** Its two long teeth, from their root down. */
function drawTeeth(figure: Figure, [x, y]: Point, wide: number, long: number): void {
	figure.draw(
		flat(
			[
				[x - wide, y],
				[x + wide, y],
				[x + wide, y + long - 1],
				[x, y + long],
				[x - wide, y + long - 1],
			],
			"y",
		),
	);
	figure.mark(
		limb(
			[
				[x + wide * 0.1, y],
				[x + wide * 0.1, y + long],
			],
			0.5,
			0.5,
			"Y",
		),
	);
}

/** An eye: a round light with a dark middle, or a line when it is shut. */
function drawEye(figure: Figure, [x, y]: Point, { isHurt, isTired }: Moment): void {
	let isShut = isHurt || isTired;
	figure.mark(
		pixels(
			isShut ? ["....", "oooo"] : ["oooo", "oxxo", "ooxo"],
			Math.round(x - 2),
			Math.round(y - 1),
		),
	);
}

/** Its head from the side: a heavy snout, open to the back of its jaws as it bites. */
function drawProfile(figure: Figure, [x, y]: Point, moment: Moment): void {
	let { bite, rear } = effortOf(moment);
	let gape = bite * 5 + rear * 3 + (moment.isTired ? 2 : 0);
	let lift = bite * 2;
	if (gape > 0)
		figure.draw(
			limb(
				[
					[x + 2, y + 5],
					[x + 10, y + 5.6 + gape],
				],
				3.4,
				2.4,
				"gG",
			),
		);
	drawTeeth(figure, [x + 13, y + 4 - lift], 2.4, 8);
	figure.draw(
		ball(x, y, 10.4, 9, "abc"),
		limb(
			[
				[x + 4, y + 1.4],
				[x + 13, y + 2.4 - lift],
			],
			6,
			3.8,
			"abc",
		),
	);
	figure.draw(ball(x + 16.4, y + 0.6 - lift, 2.4, 2.2, "tT"));
	drawEar(figure, [x - 5, y - 7], -1, true, true);
	drawEye(figure, [x + 5, y - 2.6], moment);
}

/** It from its side, facing right. */
function drawSide(figure: Figure, moment: Moment): void {
	let { isHurt, isTired, sink, step } = moment;
	let { bite, rear } = effortOf(moment);
	let push = (isHurt ? -3 : 0) + bite * 3;
	let rump: Point = [24 + push * 0.6 + rear * 3, 40 + sink * 0.6];
	let hump: Point = [35 + push - rear * 4, 34 + sink * 0.7 - rear * 9 + bite * 1.4];
	let head: Point = [
		47 + push + bite * 3 - rear * 5,
		39 + sink - rear * 19 + (isTired ? 3 : 0) - bite * 2,
	];
	drawTail(figure, [
		[rump[0] - 7, rump[1] + 3],
		[12 - bite * 2, 50 + rear],
		[4, 47 + rear * 2 - step],
		[3, 38 + rear * 8 + step + (isTired ? 9 : 0)],
	]);
	let front = (stride: number, far: number): Point =>
		rear > 0
			? [hump[0] + 17 + far, hump[1] + 5 - rear * 3 + far]
			: [hump[0] + 7 + far + stride * 3.4 + bite * 4, FLOOR - 3 - Math.max(0, stride) * 2];
	let hind = (stride: number, far: number): Point => [
		rump[0] + 1 + far + stride * 3,
		FLOOR - 3 - Math.max(0, stride) * 1.6,
	];
	drawLeg(figure, [rump[0] + 4, rump[1] + 4], hind(-step, 6), "cc", true);
	drawLeg(figure, [hump[0] + 6, hump[1] + 6], front(step, 6), "cc", false);
	figure.draw(
		ball(rump[0], rump[1], 11, 9, "abc"),
		limb([rump, hump], 8.6, 11, "abc"),
		ball(hump[0], hump[1], 12, 11.4, "abc"),
	);
	drawMane(
		figure,
		[
			[rump[0] - 7, rump[1] - 6],
			[hump[0] - 6 - rear * 3, hump[1] - 8],
			[hump[0] + 8, hump[1] - 10],
		],
		[-4 + rear * 2, 7 + rear * 5],
	);
	drawLeg(figure, [rump[0] - 1, rump[1] + 3], hind(step, 0), "abc", true);
	figure.head([head[0] - 6, head[1] + 4], () => drawProfile(figure, head, moment));
	drawLeg(figure, [hump[0] + 2, hump[1] + 7], front(-step, 0), "abc", false);
}

/** Its face from the front, with a torn ear at one side and the teeth almost to the floor. */
function drawFace(figure: Figure, [x, y]: Point, moment: Moment): void {
	let { bite, rear } = effortOf(moment);
	let gape = bite * 4 + rear * 3 + (moment.isTired ? 1.6 : 0);
	drawEar(figure, [x - 10, y - 7], -1, false, true);
	drawEar(figure, [x + 10, y - 7], 1, true, true);
	figure.draw(ball(x, y, 12.4, 10, "abc"));
	if (gape > 0) figure.draw(ball(x, y + 7.4 + gape * 0.5, 5.4, 3 + gape * 0.5, "o"));
	drawTeeth(figure, [x, y + 7.4], 3.6, 8);
	figure.draw(ball(x, y + 4.6, 6, 4.4, "gG"));
	figure.draw(ball(x, y + 2.4, 2.8, 2, "tT"));
	for (let side of [-1, 1]) drawEye(figure, [x + side * 6, y - 2], moment);
}

/** The mane from the front: a fan of broad points around its shoulders. */
function drawRuff(figure: Figure, at: Point, long: number): void {
	let edge = Array.from({ length: 13 }, (_, index) =>
		reach(at, -96 + index * 16, index % 2 === 0 ? long * 0.8 : long),
	);
	figure.draw(flat([at, ...edge], "d"));
}

/** It from the front, its head hung before the hump. */
function drawFront(figure: Figure, moment: Moment): void {
	let { isTired, sink, step } = moment;
	let { bite, rear } = effortOf(moment);
	let y = 36 + sink * 0.6 - rear * 5;
	drawTail(figure, [
		[MIDDLE + 8, 48],
		[MIDDLE + 20, 50],
		[MIDDLE + 27, 44 - step],
		[MIDDLE + 24, 34 + step + (isTired ? 11 : 0) + rear * 4],
	]);
	for (let side of [-1, 1])
		drawToes(figure, [
			MIDDLE + side * (13 - rear * 4),
			FLOOR - 3 - Math.max(0, -step * side) * 1.6,
		]);
	drawRuff(figure, [MIDDLE, y - 1 - rear * 7], 21 + rear * 4);
	figure.draw(ball(MIDDLE, y, 16, 13 + rear * 4, "abc"));
	if (rear > 0) figure.mark(ball(MIDDLE, y + 6, 9, 9, "g"));
	for (let side of [-1, 1]) {
		let paw: Point =
			rear > 0
				? [MIDDLE + side * 20, y - 5 - rear * 3]
				: [MIDDLE + side * (10 + bite * 2), FLOOR - 2.2 - Math.max(0, step * side) * 2];
		let elbow: Point = [MIDDLE + side * (rear > 0 ? 17 : 14), y + (rear > 0 ? 3 : 7)];
		figure.draw(shaped([[MIDDLE + side * 10.4, y + 1], elbow, paw], [5.6, 3, 1.8], "abc"));
		drawToes(figure, paw, rear > 0);
	}
	let head: Point = [MIDDLE, y - 2 - rear * 11 + bite * 4 + (isTired ? 3 : 0)];
	figure.head([MIDDLE, head[1] + 5], () => drawFace(figure, head, moment));
}

/** It from behind: the hump under its mane, the ears past it, and the tail to one side. */
function drawBack(figure: Figure, moment: Moment): void {
	let { isHurt, isTired, sink, step } = moment;
	let { bite, rear } = effortOf(moment);
	let y = 37 + sink * 0.6 - rear * 5;
	let head: Point = [MIDDLE, y - 14 - rear * 5 - bite * 4 + (isTired ? 3 : 0)];
	if (rear > 0)
		for (let side of [-1, 1]) {
			figure.draw(
				shaped(
					[
						[MIDDLE + side * 11, y - 1],
						[MIDDLE + side * 18, y - 1.6],
						[MIDDLE + side * 19.6, y - 9],
					],
					[5.6, 3, 1.8],
					"abc",
				),
			);
			drawToes(figure, [MIDDLE + side * 20, y - 11], true);
		}
	figure.head([MIDDLE, head[1] + 6], () => {
		drawEar(figure, [MIDDLE - 9, head[1] - 5], -1, true, false);
		drawEar(figure, [MIDDLE + 9, head[1] - 5], 1, false, false);
		figure.draw(ball(MIDDLE, head[1], 11, 8.6, "abc"));
	});
	figure.draw(ball(MIDDLE, y, 16, 13.4 + rear * 4, "abc"));
	let wide = 5 + rear * 5 + (isHurt ? 2 : 0);
	for (let down of [6, 0, -6])
		figure.draw(
			flat(
				[
					[MIDDLE - wide, y + down - 3 - rear * 4],
					[MIDDLE, y + down - 6 - rear * 3],
					[MIDDLE + wide, y + down - 3 - rear * 4],
					[MIDDLE, y + down + 5],
				],
				"d",
			),
		);
	drawTail(figure, [
		[MIDDLE + 2, y + 10],
		[MIDDLE + 11, 51],
		[MIDDLE + 22, 49 - step],
		[MIDDLE + 26, 40 + step + rear * 5 + (isTired ? 7 : 0) - (isHurt ? 5 : 0)],
	]);
	for (let side of [-1, 1])
		drawToes(figure, [MIDDLE + side * 11, FLOOR - 3 - Math.max(0, step * side) * 2]);
}

/** Draws it in a moment, from the side it is seen. */
function drawGiantRat(moment: Moment): Figure {
	let figure = new Figure(SIZE.width, SIZE.height);
	({ down: drawFront, side: drawSide, up: drawBack })[moment.view](figure, moment);
	return figure;
}

/** The Giant Rat. */
export const GIANT_RAT: StyleCreature = {
	head: 34,
	drawing: {
		...SIZE,
		feet: [MIDDLE, FLOOR],
		shadow: 1.7,
		rest: "back",
		draw: drawGiantRat,
		palettes: coatsOf({
			a: "#a8a0c4",
			b: "#706890",
			c: "#443c60",
			d: "#fff0c4",
			g: "#e8dce4",
			G: "#a898b4",
			t: "#ffb4ac",
			T: "#e07c88",
			u: "#a04c68",
			y: "#ffe048",
			Y: "#d89830",
			x: "#ffb030",
		}),
	},
};
