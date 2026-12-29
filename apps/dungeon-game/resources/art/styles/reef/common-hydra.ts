/**
 * The Hydra: a lesser kin of the one of the nest, that walks on four legs with a head on each of its three necks.
 * They bite one after another, and a neck that fire closed is a knot with a thread of smoke.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Moment } from "../../creatures/creature";
import type { Point } from "../../creatures/figure";
import type { StyleCreature } from "../look";

import { coatsOf } from "../../creatures/creature";
import { ball, choose, curve, Figure, flat, limb, pixels } from "../../creatures/figure";

/** The size of its picture, the middle of it, and where it stands. */
const SIZE = { width: 70, height: 58 } as const;
const MIDDLE = 35;
const FEET = 53;

/** One of its necks, by places counted from the middle of its shoulders. */
interface Neck {
	root: Point;
	head: Point;
	way: -1 | 0 | 1;
	/** How many heads must be gone for this one to be among them. */
	leaves: number;
	/** Where its knot is, from its root. */
	knot: Point;
}

/** Its necks in the order they are drawn: where each leaves the shoulders, where its head rests, the side it looks to, and
 * where the knot goes once it has none. */
const NECKS: Readonly<Record<"side" | "front", ReadonlyArray<Neck>>> = {
	side: [
		{ root: [5, -5], head: [5, -27], way: 1, leaves: 1, knot: [-3, -5] },
		{ root: [10, -3], head: [17, -20], way: 1, leaves: 3, knot: [0, 0] },
		{ root: [13, 1], head: [24, -10], way: 1, leaves: 2, knot: [4.4, -4] },
	],
	front: [
		{ root: [-7, -5], head: [-19, -15], way: -1, leaves: 1, knot: [-4.6, -2.4] },
		{ root: [7, -5], head: [19, -15], way: 1, leaves: 2, knot: [4.4, -3.4] },
		{ root: [0, -6], head: [3, -26], way: 0, leaves: 3, knot: [0, 0] },
	],
};

/** A head seen from the front: blunt, between two fins that open like ears. */
function drawFacingHead(figure: Figure, [x, y]: Point, isOpen: boolean, moment: Moment): void {
	let { isHurt, isTired } = moment;
	for (let side of [-1, 1])
		figure.draw(
			flat(
				[
					[x + side * 2, y - 2],
					[x + side * 5, y - 8],
					[x + side * 7, y - 4],
					[x + side * 11, y - 3],
					[x + side * 5, y + 3],
				],
				"e",
			),
		);

	if (isOpen) {
		figure.draw(ball(x, y + 4.6, 4.2, 3.6, "bc"));
		figure.mark(ball(x, y + 4.4, 3, 2.6, "r"));
	}
	figure.draw(ball(x, y, 5.6, 4.6, "abc"), ball(x, y + 2, 5, 2.8, "ab"));
	if (isOpen) figure.mark(pixels(["w....w", "w....w"], Math.round(x - 3), Math.round(y + 4)));
	else figure.mark(pixels(["oooooo"], Math.round(x - 3), Math.round(y + 3)));
	let eyes = isHurt || isTired ? ["......", "oo..oo"] : ["o....o", "xx..xx"];
	figure.mark(
		pixels(eyes, Math.round(x - 3), Math.round(y - 2)),
		pixels(["o..o"], Math.round(x - 2), Math.round(y + 1)),
	);
}

/** A head seen from its side: a square muzzle, a fin that sweeps back, and jaws that open wide to bite. */
function drawSideHead(
	figure: Figure,
	[x, y]: Point,
	way: number,
	isOpen: boolean,
	moment: Moment,
): void {
	let isShut = moment.isHurt || moment.isTired;
	let gape = isOpen ? 3 : 0.4;
	figure.draw(
		flat(
			[
				[x + way, y - 3],
				[x - way * 5, y - 8],
				[x - way * 4, y - 3.4],
				[x - way * 7, y - 1],
				[x - way * 2, y + 2],
			],
			"e",
		),
		limb(
			[
				[x, y + 1.4],
				[x + way * 6, y + 2.6 + gape],
			],
			2.8,
			1.7,
			"bc",
		),
		limb(
			[
				[x, y - 0.6],
				[x + way * 6.4, y - gape * 0.5],
			],
			4.2,
			2.7,
			"abc",
		),
	);
	if (isOpen) {
		figure.mark(
			limb(
				[
					[x + way * 2.6, y + 2.4],
					[x + way * 6.6, y + 3],
				],
				1.2,
				1,
				"r",
			),
		);
		for (let far of [4, 7.4]) figure.mark(ball(x + way * far, y + 2, 0.7, 1.1, "w"));
	} else
		figure.mark(
			limb(
				[
					[x + way * 2.4, y + 1.8],
					[x + way * 8, y + 2],
				],
				0.5,
				0.5,
				"o",
			),
		);
	figure.mark(ball(x + way * 8, y - 1.4, 0.6, 0.6, "o"));
	if (isShut)
		figure.mark(
			limb(
				[
					[x, y - 1.4],
					[x + way * 2.4, y - 1],
				],
				0.5,
				0.5,
				"o",
			),
		);
	else
		figure.mark(
			ball(x + way * 1.4, y - 1.6, 1.4, 1.2, "x"),
			ball(x + way * 1.9, y - 1.4, 0.6, 0.9, "o"),
		);
}

/** A neck that lost its head: short, tied with a cord, with a little smoke over the knot. */
function drawStump(figure: Figure, root: Point, neck: Neck, { frame }: Moment): void {
	let [across, down] = neck.knot;
	let tip: Point = [root[0] + across, root[1] + down];
	let long = Math.hypot(across, down) || 1;
	let [aside, along]: Point = [(-down / long) * 3, (across / long) * 3];
	figure.draw(
		limb([root, tip], 4, 2.2, "abc"),
		flat(
			[
				tip,
				[tip[0] + across * 0.6 + aside, tip[1] + down * 0.6 + along],
				[tip[0] + across * 0.6 - aside, tip[1] + down * 0.6 - along],
			],
			"b",
		),
	);
	figure.mark(
		limb(
			[
				[tip[0] - aside * 0.8, tip[1] - along * 0.8],
				[tip[0] + aside * 0.8, tip[1] + along * 0.8],
			],
			0.9,
			0.9,
			"k",
		),
	);
	let drift = frame % 2;
	figure.mark(
		ball(tip[0] + 0.6 + drift, tip[1] - 6 - drift, 1.6, 1.4, "gG"),
		ball(tip[0] - 0.8 + drift, tip[1] - 9.4 - drift, 1.1, 1, "g"),
	);
}

/** Where the head of a neck is: at rest, back before a bite, over whoever it bites, or low once it is tired. */
function headOf(neck: Neck, isBiting: boolean, moment: Moment): Point {
	let { frame, isHurt, isTired, step, thrust, view } = moment;
	let [x, y] = neck.head;
	let sway = (((frame + neck.leaves) % 2) - 0.5) * 1.6;
	let gather = Math.max(0, -thrust);
	let bite = Math.max(0, thrust) * (isBiting ? 1 : -0.1);
	if (isTired) return [x * 1.02 + sway * 0.4, y * 0.42 - 2 + sway];
	if (view === "side")
		return [
			x - gather * 6 + bite * 3 - (isHurt ? 3 : 0) + step * 0.6,
			y - gather * 2 + sway + bite * (-y - 4) * 0.62,
		];
	let ahead = view === "down" ? 1 : 0.1;
	return [
		x * (1 + gather * 0.06 - bite * 0.24) + sway * 0.4,
		y - gather * 3 + sway + bite * (-y - 2) * (neck.way === 0 ? 0.62 : 0.4) * ahead,
	];
}

/** A neck with its head, or what is left of it. */
function drawNeck(
	figure: Figure,
	shoulders: Point,
	neck: Neck,
	isBiting: boolean,
	moment: Moment,
): void {
	let { isHurt, isTired, phase, thrust, view } = moment;
	let root: Point = [shoulders[0] + neck.root[0], shoulders[1] + neck.root[1]];
	if (neck.leaves <= phase) {
		drawStump(figure, root, neck, moment);
		return;
	}
	let [x, y] = headOf(neck, isBiting, moment);
	let head: Point = [shoulders[0] + x, shoulders[1] + y];
	let bend: Point = [
		(root[0] + head[0]) / 2 - choose(-neck.way * 3, [view === "side", 4], [neck.way === 0, 9]),
		(root[1] + head[1]) / 2 + (neck.way === 0 ? 0 : 3) - (isTired ? 5 : 0),
	];
	let line = curve([root, bend, head]);
	figure.draw(limb(line, 4, 3, "abc"));
	for (let index = 1; index < line.length - 1; index += 2) {
		let [across, down] = line[index]!;
		if (view === "up") figure.mark(ball(across, down, 1, 1, "e"));
		else figure.mark(ball(across + (view === "side" ? 1.8 : 0), down + 0.6, 1.6, 0.8, "yY"));
	}
	let isOpen = !isTired && (isHurt || (thrust !== 0 && isBiting));
	if (neck.way === 0 && view === "down") drawFacingHead(figure, head, isOpen, moment);
	else drawSideHead(figure, head, neck.way || 1, isOpen, moment);
}

/** Its necks, the one whose turn it is to bite over the others. */
function drawNecks(figure: Figure, shoulders: Point, moment: Moment): void {
	let necks: ReadonlyArray<Neck> = moment.view === "side" ? NECKS.side : NECKS.front;
	let left = necks.filter(({ leaves }) => leaves > moment.phase);
	let turn = moment.pose === "attack" ? left[(moment.frame + 1) % left.length] : undefined;
	for (let neck of [...necks.filter((each) => each !== turn), ...(turn ? [turn] : [])])
		figure.head(shoulders, () =>
			drawNeck(figure, shoulders, neck, turn === undefined || neck === turn, moment),
		);
}

/** A leg as thick as a post, with its claws. */
function drawLeg(figure: Figure, x: number, y: number, lift: number, tones: string): void {
	figure.draw(
		limb(
			[
				[x, y],
				[x, FEET - 3 - lift],
			],
			4,
			3.4,
			tones,
		),
		ball(x + 0.4, FEET - 2 - lift, 4.4, 2.4, tones),
	);
	figure.mark(pixels(["w.w.w"], Math.round(x - 2.4), Math.floor(FEET - 1 - lift)));
}

/** Its body from its side, with a tail behind and a row of fins. */
function drawSideBody(figure: Figure, [x, y]: Point, { frame, step }: Moment): void {
	figure.draw(
		limb(
			curve([
				[x - 13, y + 1],
				[x - 22, y + 5],
				[x - 30, y - 2 - (frame % 2) * 2],
			]),
			5,
			1,
			"abc",
		),
	);
	drawLeg(figure, x - 7 - step * 2, y + 4, Math.max(0, step) * 2, "cc");
	drawLeg(figure, x + 11 + step * 2, y + 4, Math.max(0, -step) * 2, "cc");
	for (let across of [-12, -6, 0])
		figure.draw(
			flat(
				[
					[x + across - 3, y - 5],
					[x + across - 3, y - 12],
					[x + across + 4, y - 6],
				],
				"e",
			),
		);
	figure.draw(
		limb(
			[
				[x - 9, y],
				[x + 7, y - 1],
			],
			8.4,
			8,
			"abc",
		),
	);
	figure.mark(
		limb(
			[
				[x - 6, y + 5.4],
				[x + 9, y + 4],
			],
			1.8,
			2.6,
			"yY",
		),
	);
	drawLeg(figure, x - 11 + step * 2, y + 4, Math.max(0, -step) * 2, "ab");
	drawLeg(figure, x + 7 - step * 2, y + 4, Math.max(0, step) * 2, "ab");
}

/** Its body from the front or from behind. */
function drawFacingBody(figure: Figure, [x, y]: Point, { frame, step, view }: Moment): void {
	let isUp = view === "up";
	if (!isUp)
		figure.draw(
			limb(
				curve([
					[x + 6, y + 3],
					[x + 18, y + 6],
					[x + 25, y - 1 - (frame % 2) * 2],
				]),
				4.4,
				1,
				"abc",
			),
		);
	for (let side of [-1, 1])
		drawLeg(figure, x + side * 11, y + 2, Math.max(0, step * side) * 2, "bc");
	figure.draw(ball(x, y, 12, 9.4, "abc"));
	if (!isUp) {
		figure.mark(ball(x, y + 2.4, 7.4, 6.4, "yY"));
		for (let down of [0, 3.4, 6.6])
			figure.mark(
				limb(
					[
						[x - 5, y + down],
						[x + 5, y + down],
					],
					0.5,
					0.5,
					"Y",
				),
			);
		for (let side of [-1, 1])
			drawLeg(figure, x + side * 6.6, y + 5, Math.max(0, -step * side) * 2, "ab");
		return;
	}
	for (let down of [-3, 2, 7])
		figure.draw(
			flat(
				[
					[x - 3, y + down + 1],
					[x, y + down - 5],
					[x + 3, y + down + 1],
				],
				"e",
			),
		);
	figure.draw(
		limb(
			curve([
				[x, y + 6],
				[x + 7, y + 11],
				[x + 19, y + 10],
				[x + 25, y + 3 - (frame % 2) * 2],
			]),
			4.6,
			1,
			"abc",
		),
	);
}

/** It on the floor, with its legs out and every neck where it fell. */
function drawFallen(figure: Figure, moment: Moment): void {
	let way = moment.view === "up" ? -1 : 1;
	let at = (x: number, y: number): Point => [MIDDLE + x * way, y];
	let closed: Moment = { ...moment, view: "side", isHurt: false, isTired: true };
	figure.draw(limb(curve([at(-10, 47), at(-20, 50), at(-28, 47)]), 4.6, 1, "abc"));
	for (let across of [-9, 6])
		figure.draw(limb([at(across, 47), at(across + 5, 51.6)], 3.6, 3, "bc"));
	figure.draw(ball(MIDDLE - 3 * way, 45, 13, 7, "abc"));
	figure.mark(ball(MIDDLE - way, 47.4, 8, 3, "yY"));
	let ends: Point[] = [at(-13, 36), at(21, 40), at(22, 50)];
	for (let [index, end] of ends.entries()) {
		let leaves = [1, 2, 3][index]!;
		let side = index === 0 ? -way : way;
		let root = at(index === 0 ? 0 : 6, 42 + index * 1.6);
		figure.head(root, () => {
			if (leaves <= moment.phase) {
				drawStump(
					figure,
					root,
					{ ...NECKS.side[0]!, knot: index === 0 ? [-4 * way, -3] : [5 * way, -2] },
					moment,
				);
				return;
			}
			figure.draw(
				limb(
					curve([root, [(root[0] + end[0]) / 2, Math.min(root[1], end[1]) - 2], end]),
					3.8,
					3,
					"abc",
				),
			);
			drawSideHead(figure, end, side, false, closed);
		});
	}
}

/** Draws it in a moment. */
function drawHydra(moment: Moment): Figure {
	let { frame, isHurt, pose, sink, thrust, view } = moment;
	let figure = new Figure(SIZE.width, SIZE.height);
	if (pose === "fall" && frame === 1) {
		drawFallen(figure, moment);
		return figure;
	}
	let isSide = view === "side";
	let y = FEET - 14 + sink;
	let x = MIDDLE + (isSide ? -5 + thrust * 1.6 : 0) - (isHurt ? 1.6 : 0);
	if (isSide) {
		drawSideBody(figure, [x, y], moment);
		drawNecks(figure, [x, y], moment);
		return figure;
	}
	if (view === "up") drawNecks(figure, [x, y], moment);
	drawFacingBody(figure, [x, y], moment);
	if (view === "down") drawNecks(figure, [x, y + 2], moment);
	return figure;
}

/** The Hydra. */
export const COMMON_HYDRA: StyleCreature = {
	phases: 3,
	head: 48,
	drawing: {
		...SIZE,
		feet: [MIDDLE, FEET],
		shadow: 1.8,
		rest: null,
		draw: drawHydra,
		palettes: coatsOf({
			a: "#90e8d0",
			b: "#38a098",
			c: "#1c5c6c",
			d: "#ffe08c",
			e: "#f0a848",
			f: "#a86030",
			y: "#e8f4d8",
			Y: "#98c0a8",
			k: "#d8b888",
			g: "#d8d4e0",
			G: "#8c889c",
			r: "#b03050",
			x: "#fff080",
		}),
	},
};
