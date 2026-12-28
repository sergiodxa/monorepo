/**
 * The Gorgon: a serpent that stands on its own coil, with plates down its belly, two clawed arms and a crown of living
 * snakes. They sleep around its face until they all stand up together.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Moment } from "../../creatures/creature";
import type { Point } from "../../creatures/figure";
import type { StyleCreature } from "../look";

import { coatsOf } from "../../creatures/creature";
import { ball, choose, curve, Figure, flat, limb, pixels, shaped } from "../../creatures/figure";

/** The size of its drawing, its middle and the line it rests on. */
const SIZE = { width: 56, height: 58 } as const;
const MIDDLE = 28;
const FLOOR = 52;

/** A snake of its head, from the crown: where its neck starts, where it bends and where its head is. */
interface Snake {
	root: Point;
	bend: Point;
	tip: Point;
}

/** From the side, asleep: two rise from behind and bend over the skull, the others lie over the brow and the temple. */
const SLEEPING_SIDE: ReadonlyArray<Snake> = [
	{ root: [-5, -1], bend: [-13, -2], tip: [-11.4, -7.6] },
	{ root: [-2, -4], bend: [-6, -11], tip: [-1.4, -12] },
	{ root: [2, -4], bend: [2.6, -8.4], tip: [7.4, -7.4] },
	{ root: [-5, 1], bend: [-10.4, 4], tip: [-7, 8.6] },
];

/** From the side, awake: all of them reared up and thrown forward. */
const AWAKE_SIDE: ReadonlyArray<Snake> = [
	{ root: [-5, -1], bend: [-16, -3], tip: [-12, -10.6] },
	{ root: [-2, -4], bend: [-7, -15], tip: [-0.6, -18] },
	{ root: [2, -4], bend: [2, -11.4], tip: [9.6, -11] },
	{ root: [-5, 1], bend: [-13, 5], tip: [-8, 10.6] },
];

/** From the front, asleep: the half of the fan at its left, which the other half mirrors. */
const SLEEPING_FRONT: ReadonlyArray<Snake> = [
	{ root: [5, 2], bend: [11, 1], tip: [12, 7.4] },
	{ root: [6, -1], bend: [11, -6], tip: [14, -2.4] },
	{ root: [3.4, -4], bend: [4, -11], tip: [8, -11] },
];

/** From the front, awake: the same fan, wide open. */
const AWAKE_FRONT: ReadonlyArray<Snake> = [
	{ root: [5, 2], bend: [13, -1], tip: [15.4, 5.4] },
	{ root: [6, -1], bend: [12, -10], tip: [17, -6] },
	{ root: [3.4, -4], bend: [4, -14], tip: [9.6, -16.4] },
];

/** The neck of a snake, thick where it leaves the crown, and how far it has moved from where it rests. */
function drawNeck(figure: Figure, places: readonly [Point, Point, Point], isAwake: boolean): void {
	let line = curve(places);
	figure.draw(shaped(line, [2.4, 2.2, 2, 1.8, 1.6, 1.5, 1.4, 1.4, 1.5], "gG"));
	if (isAwake) figure.mark(ball(...line[4]!, 1.4, 1.4, "s"));
}

/** A snake from the side: a wedge of a head that looks where its owner looks, with its tongue out once it wakes. */
function drawSideSnake(figure: Figure, at: Point, index: number, moment: Moment): void {
	let { frame, isHurt, isTired, thrust } = moment;
	let isAwake = thrust !== 0 && !isHurt;
	let isLimp = isHurt || isTired;
	let { bend, root, tip } = (isAwake ? AWAKE_SIDE : SLEEPING_SIDE)[index]!;
	let sway = (frame + index) % 2 === 0 ? 0.6 : -0.6;
	let lunge = Math.max(0, thrust) * 3;
	let [x, y]: Point = [at[0] + tip[0] + sway + lunge, at[1] + tip[1] + (isLimp ? 2.4 : 0)];
	drawNeck(
		figure,
		[
			[at[0] + root[0], at[1] + root[1]],
			[at[0] + bend[0], at[1] + bend[1]],
			[x, y],
		],
		isAwake,
	);
	if (isAwake)
		figure.mark(
			limb(
				[
					[x + 5, y + 1.4],
					[x + 7.4, y + 1.8],
				],
				0.5,
				0.5,
				"r",
			),
		);
	figure.draw(
		flat(
			[
				[x - 2.6, y - 2.4],
				[x + 1.6, y - 2.6],
				[x + 5.6, y + 0.4],
				[x + 5, y + 2.2],
				[x - 1.6, y + 2.6],
			],
			"g",
		),
	);
	figure.mark(
		flat(
			[
				[x - 2, y + 1.2],
				[x + 5.4, y + 1.2],
				[x + 5, y + 2.2],
				[x - 1.6, y + 2.6],
			],
			"G",
		),
	);
	figure.mark(pixels([isLimp ? "oo" : "x"], Math.round(x + 1), Math.round(y - 1)));
}

/** A snake from the front or from behind: its head turned out and to whoever looks at it. */
function drawFrontSnake(
	figure: Figure,
	at: Point,
	index: number,
	side: number,
	moment: Moment,
): void {
	let { frame, isHurt, isTired, thrust, view } = moment;
	let isAwake = thrust !== 0 && !isHurt;
	let isLimp = isHurt || isTired;
	let { bend, root, tip } = (isAwake ? AWAKE_FRONT : SLEEPING_FRONT)[index]!;
	let sway = (frame + index) % 2 === 0 ? 0.6 : -0.6;
	let [x, y]: Point = [
		at[0] + side * (tip[0] + sway),
		at[1] + tip[1] + (isLimp ? 2.4 : 0) + Math.max(0, thrust) * 1.6,
	];
	drawNeck(
		figure,
		[
			[at[0] + side * root[0], at[1] + root[1]],
			[at[0] + side * bend[0], at[1] + bend[1]],
			[x, y],
		],
		isAwake,
	);
	if (view === "up") {
		figure.draw(ball(x, y, 3, 2.8, "gG"));
		return;
	}
	let nose = x + side * 1.2;
	if (isAwake)
		figure.mark(
			limb(
				[
					[nose, y + 4],
					[nose + side * 0.6, y + 6],
				],
				0.5,
				0.5,
				"r",
			),
		);
	figure.draw(
		flat(
			[
				[x - 3.2, y - 1.4],
				[x - 1.6, y - 3],
				[x + 1.6, y - 3],
				[x + 3.2, y - 1.4],
				[nose + 1.8, y + 3.4],
				[nose - 1.8, y + 3.4],
			],
			"g",
		),
	);
	figure.mark(pixels([isLimp ? "o..o" : "x..x"], Math.round(x - 2), Math.round(y - 1)));
	figure.mark(
		limb(
			[
				[nose - 1, y + 2.8],
				[nose + 1, y + 2.8],
			],
			0.6,
			0.6,
			"G",
		),
	);
}

/** Its eyes: bright slits at rest, and full of light as it looks. */
function drawGaze(figure: Figure, [x, y]: Point, { isHurt, isTired, thrust, view }: Moment): void {
	let isLit = thrust !== 0 && !isHurt;
	for (let side of view === "side" ? [1] : [-1, 1]) {
		let eye = x + side * (view === "side" ? 2.6 : 4);
		if (isHurt || isTired)
			figure.mark(
				limb(
					[
						[eye - 1.6, y + 0.4],
						[eye + 1.6, y + 0.4],
					],
					0.6,
					0.6,
					"o",
				),
			);
		else
			figure.mark(
				ball(eye, y, 2.5, 2.3, isLit ? "w" : "x"),
				...(isLit ? [ball(eye, y, 1.3, 1.2, "x")] : [ball(eye, y, 0.6, 1.8, "o")]),
			);
	}
}

/** Its face: the wide wedge of a viper with a pale jaw. */
function drawFace(figure: Figure, [x, y]: Point, moment: Moment): void {
	let isOpen = moment.thrust > 0 || moment.isHurt;
	if (moment.view === "side") {
		figure.draw(
			limb(
				[
					[x, y + 3],
					[x + 7, y + 4 + (isOpen ? 1.6 : 0)],
				],
				2.8,
				1.8,
				"y",
			),
		);
		figure.draw(
			ball(x, y, 7, 6, "abc"),
			limb(
				[
					[x + 2, y + 1],
					[x + 7.6, y + 2],
				],
				3.6,
				2,
				"abc",
			),
		);
	} else {
		figure.draw(ball(x, y - 0.6, 8, 6, "abc"), ball(x, y + 3, 6, 3.8, "abc"));
		figure.mark(ball(x, y + 5, 4.8, 1.7, "y"));
		figure.mark(
			isOpen
				? ball(x, y + 4.4, 3, 1.5, "o")
				: limb(
						[
							[x - 4.4, y + 3.4],
							[x + 4.4, y + 3.4],
						],
						0.5,
						0.5,
						"o",
					),
		);
	}
	drawGaze(figure, [x, y - 0.6], moment);
}

/** Its head with the snakes that grow from its crown. */
function drawHead(figure: Figure, at: Point, moment: Moment): void {
	if (moment.view === "side") {
		for (let index of [0, 1, 2]) drawSideSnake(figure, at, index, moment);
		drawFace(figure, at, moment);
		drawSideSnake(figure, at, 3, moment);
		return;
	}
	let fan = (rows: ReadonlyArray<number>): void => {
		for (let index of rows)
			for (let side of [-1, 1]) drawFrontSnake(figure, at, index, side, moment);
	};
	if (moment.view === "down") {
		fan([0, 1, 2]);
		drawFace(figure, at, moment);
		return;
	}
	figure.draw(ball(at[0], at[1], 7.4, 6.4, "abc"));
	fan([0, 1, 2]);
}

/** Its body: a straight trunk that widens into one coil on the floor, with the end of the tail beside it. */
function drawBody(figure: Figure, [x, y]: Point, { step, view }: Moment): void {
	let way = view === "up" ? 1 : -1;
	let isSide = view === "side";
	let base = FLOOR - 5;
	let front = isSide ? 2.6 : 0;
	let tail = curve([
		[MIDDLE + way * 8, base + 1.4],
		[MIDDLE + way * 17, base + 1],
		[MIDDLE + way * 20 + step, base - 5],
		[MIDDLE + way * 16 + step, base - 9],
	]);
	figure.draw(limb(tail, 4.4, 0.9, "abc"));
	figure.draw(ball(MIDDLE, base, 13.4, 5.6, "abc"));
	figure.draw(
		shaped(
			[
				[x, y - 7],
				[x, y - 2.4],
				[x, y + 5],
				[MIDDLE, base - 1.6],
			],
			[3, 5.6, 4.4, 7],
			"abc",
		),
	);
	if (view === "up") {
		for (let down of [2, 8])
			figure.mark(
				flat(
					[
						[x - 2.6, y + down],
						[x, y + down - 2.6],
						[x + 2.6, y + down],
						[x, y + down + 2.6],
					],
					"c",
				),
			);
		return;
	}
	let wide = isSide ? 2.4 : 3.4;
	figure.mark(
		limb(
			[
				[x + front * 0.8, y - 5],
				[x + front, y + 3],
				[MIDDLE + front * 1.4, base],
			],
			wide,
			wide + 1.6,
			"y",
		),
	);
	for (let down = -2; y + down < base + 3; down += 4) {
		let half = wide + 0.4 + Math.max(0, down) * 0.1;
		figure.mark(
			limb(
				[
					[x + front - half, y + down],
					[x + front + half, y + down],
				],
				0.5,
				0.5,
				"Y",
			),
		);
	}
}

/** The place at a share of the way between two others. */
function between(from: Point, to: Point, share: number): Point {
	return [from[0] + (to[0] - from[0]) * share, from[1] + (to[1] - from[1]) * share];
}

/** A hand of three long claws that open along the way it points. */
function drawClaws(figure: Figure, [x, y]: Point, [dx, dy]: Point, tone: string): void {
	let at = (along: number, across: number): Point => [
		x + dx * along - dy * across,
		y + dy * along + dx * across,
	];
	for (let across of [-2.4, 0, 2.4])
		figure.draw(
			flat(
				[at(1.6, across - 1), at(6 - Math.abs(across) * 0.3, across * 1.4), at(1.6, across + 1)],
				"w",
			),
		);
	figure.draw(
		flat([at(-0.6, -1.4), at(1.4, -3), at(3, -2.6), at(3, 2.6), at(1.4, 3), at(-0.6, 1.4)], tone),
	);
}

/** A scaly arm: low at rest, open as it calls its look, and forward as it gives it. */
function drawArm(figure: Figure, [x, y]: Point, side: number, moment: Moment): void {
	let { isHurt, isTired, step, thrust, view } = moment;
	let isSide = view === "side";
	let isFar = isSide && side < 0;
	let hand = choose<Point>(
		isSide ? [x + 7 + side, y + 4 + step * side] : [x + side * 10, y + 6 + step * side],
		[isHurt, [x + (isSide ? 9 + side : side * 13), y]],
		[isTired, [x + (isSide ? 6 + side : side * 9.4), y + 7.4]],
		[thrust < 0, isSide ? [x + 10 + side * 2, y - 5 - side] : [x + side * 15, y + 1.6]],
		[
			thrust > 0,
			isSide ? [x + 12 + thrust * 2, y - 1 + side * 2] : [x + side * 13, y + 4 + thrust * 3],
		],
	);
	let start: Point = [x + (isSide ? side - 1 : side * 4.6), y - 2.6];
	let middle = between(start, hand, 0.45);
	let elbow: Point = [middle[0] + (isSide ? -1.6 : side * 2.4), middle[1] + 2.6];
	let long = Math.hypot(hand[0] - elbow[0], hand[1] - elbow[1]) || 1;
	figure.draw(
		shaped(
			[start, elbow, between(elbow, hand, 0.45), hand],
			[3.4, 1.6, 2.9, 1.2],
			isFar ? "c" : "abc",
		),
	);
	drawClaws(
		figure,
		hand,
		[(hand[0] - elbow[0]) / long, (hand[1] - elbow[1]) / long],
		isFar ? "c" : "b",
	);
}

/** Draws it in a moment. */
function drawGorgon(moment: Moment): Figure {
	let { isHurt, isTired, sink, thrust, view } = moment;
	let figure = new Figure(SIZE.width, SIZE.height);
	let isSide = view === "side";
	let push = isSide ? choose(thrust * 3, [isHurt, -3]) : 0;
	let hit = Math.max(0, thrust);
	let middle: Point = [
		MIDDLE + push * 0.6,
		FLOOR - 19 + sink + hit * 1.4 - Math.max(0, -thrust) * 1.4 + (isTired ? 1.6 : 0),
	];
	let head: Point = [MIDDLE + push + (isSide ? 1 : 0), middle[1] - 11 + (isTired ? 1.4 : 0)];
	if (isSide) drawArm(figure, middle, -1, moment);
	drawBody(figure, middle, moment);
	if (!isSide) for (let side of [-1, 1]) drawArm(figure, middle, side, moment);
	figure.head([head[0], head[1] + 6], () => drawHead(figure, head, moment));
	if (isSide) drawArm(figure, middle, 1, moment);
	return figure;
}

/** The Gorgon. */
export const GORGON: StyleCreature = {
	head: 40,
	drawing: {
		...SIZE,
		feet: [MIDDLE, FLOOR],
		shadow: 1.3,
		rest: "side",
		draw: drawGorgon,
		palettes: coatsOf({
			a: "#c8e860",
			b: "#7cb840",
			c: "#3c7440",
			g: "#b47cf0",
			G: "#6440b4",
			s: "#ffb848",
			r: "#e84858",
			y: "#fff4c0",
			Y: "#d8bc78",
			x: "#ffe040",
		}),
	},
};
