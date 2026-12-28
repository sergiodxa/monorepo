/**
 * The Harpy: a bird as large as a person, with a stern face under hair of bright feathers and wings where arms would
 * be. It throws its feathers from the air and has to come down to rest.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Moment } from "../../creatures/creature";
import type { Point } from "../../creatures/figure";
import type { StyleCreature } from "../look";

import { coatsOf } from "../../creatures/creature";
import { ball, choose, Figure, flat, limb, pixels } from "../../creatures/figure";

/** The size of its drawing and where its shadow falls. */
const FRAME = { width: 72, height: 56 } as const;
const FEET: Point = [36, 46];

/** How high it flies over its shadow, which it comes down by to rest. */
const LIFT = 7;

/** How a wing is held: where its wrist and its tip are from the shoulder, going outwards. */
interface Hold {
	wrist: Point;
	tip: Point;
}

/** How it holds its wings in a moment: beating, high before a throw, swept down, or folded. */
function holdOf({ frame, isHurt, isTired, pose, thrust }: Moment): Hold {
	let beats: ReadonlyArray<Hold> = [
		{ wrist: [9, -6], tip: [21, -6] },
		{ wrist: [10, -2], tip: [22, 3] },
		{ wrist: [9, 2], tip: [18, 11] },
		{ wrist: [10, -2], tip: [22, 3] },
	];
	return choose<Hold>(
		beats[frame]!,
		[isTired, { wrist: [6, 2], tip: [4, 16] }],
		[pose === "fall", { wrist: [8, 3], tip: [18, 12] }],
		[isHurt, { wrist: [8, -4], tip: [13, 9] }],
		[thrust < 0, { wrist: [11, -9], tip: [16, -21 - thrust * -2] }],
		[thrust === 1, { wrist: [9, 5], tip: [10, 19] }],
		[thrust > 0, { wrist: [12, -2], tip: [24, 5] }],
	);
}

/** One wing from its shoulder: four long feathers, each its own shape, under one arm of plumage. */
function drawWing(figure: Figure, [x, y]: Point, side: number, { tip, wrist }: Hold): void {
	let at = ([out, down]: Point): Point => [x + side * out, y + down];
	let spread = Math.max(0, -tip[1] - 8) * 0.8;
	let feather = (share: number): void => {
		let from: Point = [wrist[0] * (1 - share * 0.8), wrist[1] * (1 - share) + share * 2];
		let bow = Math.sin(share * Math.PI) * 3;
		let to: Point = [
			tip[0] * (1 - share) + share * 3 + (wrist[0] * bow) / 12 + spread * Math.sin(share * Math.PI),
			tip[1] * (1 - share) + share * 9 + bow,
		];
		figure.draw(limb([at(from), at(to)], 2.8, 1.8, "bc"));
	};
	for (let share of [0.9, 0.6, 0.3, 0]) feather(share);
	figure.draw(limb([at([0, 0]), at(wrist)], 3.8, 3.4, "abb"));
}

/** A foot with three talons, tucked in the air and open as it strikes or stands. */
function drawFoot(figure: Figure, hip: Point, [x, y]: Point, way: number): void {
	figure.draw(limb([hip, [x, y - 2]], 3, 1.8, "bc"));
	figure.draw(
		limb(
			[
				[x, y - 2.4],
				[x + way * 0.6, y],
			],
			1.5,
			1.3,
			"yY",
		),
		...[-2.6, 0, 2.6].map((across) =>
			limb(
				[
					[x + way * 0.6, y - 0.4],
					[x + way + across, y + 1.2],
				],
				1.1,
				0.9,
				"yY",
			),
		),
	);
}

/** The tail, a fan of three wide feathers. */
function drawTail(figure: Figure, [x, y]: Point, lean: number): void {
	for (let across of [-5, 5, 0])
		figure.draw(
			limb(
				[
					[x, y],
					[x + across + lean, y + 8],
				],
				2,
				2.6,
				across === 0 ? "ab" : "bc",
			),
		);
}

/** The ruff at its neck, one pale piece that parts the head from the plumage. */
function drawRuff(figure: Figure, [x, y]: Point, half: number): void {
	figure.draw(
		flat(
			[
				[x - half, y - 3],
				[x + half, y - 3],
				[x + half * 0.8, y + 2],
				[x + half * 0.3, y + 2.4],
				[x, y + 6],
				[x - half * 0.3, y + 2.4],
				[x - half * 0.8, y + 2],
			],
			"m",
		),
	);
}

/** Its hair of feathers: one bold shape swept back into a few points. */
function drawCrest(figure: Figure, [x, y]: Point, { isTired, thrust, view }: Moment): void {
	let up = choose(0, [isTired, -3], [thrust < 0, 2.4]);
	if (view === "side") {
		let edge: ReadonlyArray<Point> = [
			[4, -7],
			[-5, -12 - up],
			[-5, -8],
			[-13, -7 - up],
			[-9, -2],
			[-14, 3],
			[-6, 7],
			[2, 4],
		];
		figure.draw(
			flat(
				edge.map(([out, down]): Point => [x + out, y + down]),
				"e",
			),
		);
		return;
	}
	let half = (side: number): Point[] =>
		[
			[4, -7],
			[8, -11 - up],
			[8.6, -5],
			[13, -4 - up],
			[10, 1],
			[12, 6],
			[6, 6],
		].map(([out, down]): Point => [x + side * out!, y + down!]);
	figure.draw(flat([[x, y - 13 - up], ...half(1), ...half(-1).reverse()], "e"));
}

/** The face: pale, with stern eyes under a fringe and a mouth that opens to shriek. */
function drawFace(figure: Figure, [x, y]: Point, moment: Moment): void {
	let { isHurt, isTired, thrust, view } = moment;
	let isSide = view === "side";
	let front = isSide ? 1.6 : 0;
	figure.draw(ball(x + front, y + 0.8, isSide ? 6.6 : 7.4, 6.8, "ssS"));
	let left = choose(
		["oo..", ".ooo", ".xxo", ".xxo"],
		[isHurt, ["....", "oo..", "..oo", "oo.."]],
		[isTired, ["....", "....", "oooo", ".oo."]],
	);
	let right = left.map((row) => Array.from(row).reverse().join(""));
	let top = Math.round(y - 1.4);
	if (isSide) figure.mark(pixels(right, Math.round(x + 3), top));
	else figure.mark(pixels(left, Math.round(x - 6), top), pixels(right, Math.round(x + 2), top));
	let mouth = thrust !== 0 || isHurt ? ["oooo", "otto", ".oo."] : ["oo"];
	let wide = mouth[0]!.length;
	figure.mark(pixels(mouth, Math.round(x + (isSide ? 5 : 0) - wide / 2), Math.round(y + 4)));
	drawFringe(figure, [x + front, y], isSide);
}

/** The fringe, which comes to a point between its eyes. */
function drawFringe(figure: Figure, [x, y]: Point, isSide: boolean): void {
	let end = isSide ? 6 : 8;
	figure.draw(
		flat(
			[
				[x - 8, y + 1],
				[x - 7, y - 5],
				[x - 3, y - 8],
				[x + 3, y - 8],
				[x + end - 1, y - 5],
				[x + end, y + (isSide ? -2 : 1)],
				[x + end - 3, y - 3],
				[x + (isSide ? 1.6 : 0), y - 1.6],
				[x - 5, y - 3],
			],
			"e",
		),
	);
	figure.mark(
		limb(
			[
				[x - 4, y - 5],
				[x + 2, y - 6],
			],
			1.3,
			1.1,
			"d",
		),
	);
}

/** The head with its hair, and from behind nothing but the hair. */
function drawHead(figure: Figure, [x, y]: Point, moment: Moment): void {
	drawCrest(figure, [x, y], moment);
	if (moment.view !== "up") {
		drawFace(figure, [x, y], moment);
		return;
	}
	figure.draw(ball(x, y, 8, 7.6, "dee"));
	figure.mark(
		flat(
			[
				[x - 6, y + 2],
				[x + 6, y + 2],
				[x + 3, y + 7],
				[x, y + 11],
				[x - 3, y + 7],
			],
			"e",
		),
	);
	figure.mark(
		limb(
			[
				[x - 3, y - 3],
				[x - 2, y + 3],
			],
			1.3,
			1.1,
			"d",
		),
	);
}

/** How high it is in a moment: it sinks to the floor to rest and once it has fallen. */
function heightOf({ isTired, pose, sink, thrust }: Moment): number {
	if (pose === "fall") return 32 + sink * 2;
	return 30 + (isTired ? LIFT + sink * 0.5 + 1 : sink * 1.4) + Math.max(0, thrust) * 3;
}

/** It from the front or from behind. */
function drawFacing(figure: Figure, moment: Moment): void {
	let { frame, isTired, thrust, view } = moment;
	let isUp = view === "up";
	let x = 36;
	let y = heightOf(moment);
	let hold = holdOf(moment);
	let strike = Math.max(0, thrust);
	if (!isUp) drawTail(figure, [x, y + 6], 0);
	if (!isTired) for (let side of [-1, 1]) drawWing(figure, [x + side * 5, y - 2], side, hold);
	for (let side of [-1, 1])
		drawFoot(
			figure,
			[x + side * 3, y + 6],
			[x + side * (3.4 + strike * 2), y + 13.4 + strike * 1.6 - (isTired ? 0 : (frame % 2) * 0.6)],
			0,
		);
	figure.draw(ball(x, y + 1, 7, 8.4, "abc"));
	if (!isUp) drawRuff(figure, [x, y - 2], 6.6);
	if (isTired) for (let side of [-1, 1]) drawWing(figure, [x + side * 6, y - 3], side, hold);
	if (isUp) drawTail(figure, [x, y + 5], 0);
	let head: Point = [x, y - 12 + (isTired ? 3 : 0) + (isUp ? 0 : strike * 2)];
	figure.head([x, y - 6], () => drawHead(figure, head, moment));
}

/** It from the side: it leans into the air, and strikes with its feet ahead. */
function drawSide(figure: Figure, moment: Moment): void {
	let { isHurt, isTired, thrust } = moment;
	let x = 35 + choose(thrust * 2, [isHurt, -2]);
	let y = heightOf(moment);
	let strike = Math.max(0, thrust);
	let hold = holdOf(moment);
	let back: Hold = isTired
		? { wrist: [3, 2], tip: [13, 14] }
		: { wrist: [hold.wrist[0] * 0.5, hold.wrist[1]], tip: [hold.tip[0] * 0.9, hold.tip[1]] };
	if (!isTired)
		drawWing(figure, [x + 3, y - 3], -1, { ...back, tip: [back.tip[0] - 6, back.tip[1] - 2] });
	for (let across of [2, -1])
		drawFoot(figure, [x + across - 1, y + 5], [x + across + strike * 8, y + 13.4 - strike * 2], 1);
	drawTail(figure, [x - 5, y + 4], -5);
	figure.draw(ball(x, y + 1, 7, 8, "abc"), ball(x + 2, y - 3, 6, 5, "abc"));
	drawRuff(figure, [x + 3, y - 2], 5);
	let head: Point = [x + 5 + strike, y - 12 + strike * 2 + (isTired ? 3 : 0)];
	figure.head([x + 3, y - 6], () => drawHead(figure, head, moment));
	drawWing(figure, [x - 1, y - 3], -1, back);
}

/** It on the floor, on its back, with its wings open under it. */
function drawFallen(moment: Moment): Figure {
	let figure = new Figure(FRAME.width, FRAME.height);
	let [x, y] = [36, 48];
	drawTail(figure, [x + 5, y - 3], 9);
	figure.draw(ball(x, y - 1, 9, 6, "abc"));
	for (let across of [4, 8]) drawFoot(figure, [x + across - 1, y - 3], [x + across + 3, y - 9], 1);
	drawWing(figure, [x - 3, y - 1], 1, { wrist: [8, 3], tip: [24, 5] });
	figure.head([x - 7, y], () => {
		let isBehind = moment.view === "up";
		drawHead(figure, [x - 12, y - 1], { ...moment, isTired: true, view: isBehind ? "up" : "down" });
	});
	return figure;
}

/** Draws it in a moment. */
function drawHarpy(moment: Moment): Figure {
	if (moment.pose === "fall" && moment.frame === 1) return drawFallen(moment);
	let figure = new Figure(FRAME.width, FRAME.height);
	if (moment.view === "side") drawSide(figure, moment);
	else drawFacing(figure, moment);
	return figure;
}

/** The Harpy. */
export const HARPY: StyleCreature = {
	head: 46,
	drawing: {
		...FRAME,
		feet: FEET,
		shadow: 0.9,
		lift: LIFT,
		rest: null,
		draw: drawHarpy,
		palettes: coatsOf({
			a: "#68c0e8",
			b: "#3880c8",
			c: "#285090",
			d: "#ffb850",
			e: "#e86838",
			f: "#983840",
			m: "#fff0d0",
			s: "#ffd8b8",
			S: "#e0a088",
			t: "#d84860",
			y: "#ffd050",
			Y: "#c08830",
			x: "#38d890",
		}),
	},
};
