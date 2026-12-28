/**
 * The Troll: a hill that learned to walk. Moss grows on its bent back, its nose hangs before its face, and its
 * knuckles reach the floor; the arm it drags behind is the one that comes around.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Moment } from "../../creatures/creature";
import type { Point } from "../../creatures/figure";
import type { StyleCreature } from "../look";

import { coatsOf } from "../../creatures/creature";
import { ball, choose, Figure, flat, limb, pixels, reach, shaped } from "../../creatures/figure";

/** The size of its drawing and the place of its feet. */
const FRAME = { width: 78, height: 64 } as const;
const FEET: Point = [39, 57];

/** The place at a share of the way between two others. */
function between([x, y]: Point, [toX, toY]: Point, share: number): Point {
	return [x + (toX - x) * share, y + (toY - y) * share];
}

/**
 * An arm of stone: a boulder for a shoulder, a thin elbow and a forearm that swells down to a fist as large as its
 * head is wide. The thumb crosses the side of the fist nearest to its shoulder.
 */
function drawArm(
	figure: Figure,
	[shoulder, elbow, hand]: ReadonlyArray<Point>,
	tones: string,
): void {
	let angle = (Math.atan2(hand![0] - elbow![0], elbow![1] - hand![1]) * 180) / Math.PI;
	let at = (along: number, across: number): Point =>
		reach(reach(hand!, angle, along), angle + 90, across);
	let inner = at(0, 1)[0] < hand![0] === shoulder![0] < FEET[0] ? -1 : 1;
	figure.draw(
		shaped(
			[
				shoulder!,
				between(shoulder!, elbow!, 0.45),
				elbow!,
				between(elbow!, hand!, 0.45),
				between(elbow!, hand!, 0.8),
			],
			[6.4, 4.8, 2.6, 5.4, 3.6],
			tones,
		),
	);
	figure.draw(
		flat(
			[at(-4, -4), at(0, -7), at(5, -6.4), at(6, 0), at(5, 6.4), at(0, 7), at(-4, 4)],
			tones[1]!,
		),
		ball(hand![0] - 1.6, hand![1] - 2, 4.4, 3.2, tones[0]!),
		limb([at(-1, inner * 6), at(3.4, inner * 3)], 2.2, 1.8, tones.slice(0, 2)),
	);
	figure.mark(
		...[-2.6, 1.4].map((across) =>
			limb([at(2.6, across * inner), at(5.4, across * inner)], 0.6, 0.6, tones[2]!),
		),
	);
}

/** Tufts of moss along a line, with a few pale ones where the light falls. */
function drawMoss(figure: Figure, places: ReadonlyArray<readonly [number, number, number]>): void {
	figure.draw(...places.map(([x, y, size]) => ball(x, y, size, size * 0.8, "def")));
	figure.mark(...places.map(([x, y, size]) => ball(x - size * 0.4, y - size * 0.4, 0.9, 0.7, "y")));
}

/** A leg, short and bowed, with a calf over a wide foot of three toes. */
function drawLeg(figure: Figure, hip: Point, [x, y]: Point): void {
	let way = Math.sign(x - hip[0]);
	let knee: Point = [(hip[0] + x) / 2 + way * 1.6, (hip[1] + y) / 2 - 1];
	figure.draw(shaped([hip, knee, [x, y - 3]], [6, 4.8, 3], "abc"));
	figure.draw(
		flat(
			[
				[x - 3, y - 4.4],
				[x + 3, y - 4.4],
				[x + 6.4, y - 0.6],
				[x + 6.4, y + 2],
				[x - 6.4, y + 2],
				[x - 6.4, y - 0.6],
			],
			"b",
		),
		...[-4.4, 0, 4.4].map((across) => ball(x + across, y + 0.4, 2.3, 1.9, "ab")),
	);
}

/** The hide around its hips, torn along its edge, with a rope for a belt. */
function drawHide(figure: Figure, [x, y]: Point, half: number): void {
	let edge = [0, 1, 2, 3, 4, 5, 6].map((index): Point => [
		x + half - (index * half) / 3,
		y + (index % 2 === 0 ? 11 : 7),
	]);
	figure.draw(flat([[x - half + 1, y], [x + half - 1, y], ...edge], "h"));
	figure.mark(ball(x - half * 0.4, y + 4, 2, 1.4, "H"), ball(x + half * 0.5, y + 5, 1.6, 1.2, "H"));
	figure.draw(
		limb(
			[
				[x - half + 1, y],
				[x + half - 1, y],
			],
			1.2,
			1.2,
			"rR",
		),
	);
}

/** An ear that hangs, longer when it is hurt or tired. */
function drawEar(figure: Figure, [x, y]: Point, side: number, droop: number): void {
	figure.draw(
		flat(
			[
				[x + side * 5, y - 3],
				[x + side * 13, y - 4 + droop],
				[x + side * 11, y + 1 + droop],
				[x + side * 5, y + 3],
			],
			"b",
		),
	);
}

/** Its eyes, small under one brow. */
function drawEyes(figure: Figure, [x, y]: Point, { isHurt, isTired, view }: Moment): void {
	let isShut = isHurt || isTired;
	let places = view === "side" ? [3] : [-6, 4];
	for (let across of places)
		figure.mark(
			pixels(isShut ? ["..", "oo"] : ["xx", "xo"], Math.round(x + across), Math.round(y - 2)),
		);
	let far = view === "side" ? 0 : -7;
	figure.draw(
		limb(
			[
				[x + far, y - 5],
				[x + (view === "side" ? 3 : 0), y - 3.6],
				[x + 7, y - 5],
			],
			1.3,
			1.3,
			"bc",
		),
	);
}

/** Its mouth, open as it strikes, with two teeth from below. */
function drawMouth(figure: Figure, [x, y]: Point, { isHurt, thrust, view }: Moment): void {
	if (thrust > 0 || isHurt) figure.mark(ball(x, y, 5, 2.2, "k"));
	else
		figure.mark(
			limb(
				[
					[x - 5, y],
					[x + 5, y],
				],
				0.6,
				0.6,
				"o",
			),
		);
	for (let across of view === "side" ? [2.4] : [-4.6, 3])
		figure.mark(pixels(["ww", "ww"], Math.round(x + across), Math.round(y - 2)));
}

/** Its nose, wide and round like a potato, with two nostrils. */
function drawNose(figure: Figure, [x, y]: Point, isSide: boolean): void {
	figure.draw(
		ball(x, y, isSide ? 4 : 3.8, 3.2, "nNN"),
		ball(x - 1.4, y - 1.4, 1.6, 0.9, "a"),
		pixels(isSide ? ["o"] : ["o..o"], Math.round(x + (isSide ? 1.4 : -2)), Math.round(y + 1)),
	);
}

/** The head: wider at the jaw than at the brow, with the nose over the mouth. */
function drawHead(figure: Figure, [x, y]: Point, moment: Moment): void {
	let { isHurt, isTired, thrust, view } = moment;
	let isSide = view === "side";
	let droop = choose(1, [isHurt || isTired, 5], [thrust < 0, -2]);
	for (let side of isSide ? [-1] : [-1, 1]) drawEar(figure, [x, y], side, droop);
	let front = isSide ? 3 : 0;
	figure.draw(ball(x, y - 1.6, 7.6, 7, "abc"), ball(x + front, y + 4, 8.4, 5, "abc"));
	drawMoss(figure, [
		[x - 4, y - 7, 3],
		[x + 3, y - 7, 2.8],
		[x - 1, y - 9, 3],
	]);
	if (view === "up") return;
	drawMouth(figure, [x + front * 1.3, y + 6], moment);
	drawEyes(figure, [x, y], moment);
	drawNose(figure, [x + (isSide ? 9.4 : 0), y + 2], isSide);
}

/** The joints of an arm from the front, the one that strikes on the left of the picture. */
function frontArm([x, y]: Point, side: number, { isHurt, isTired, step, thrust }: Moment): Point[] {
	let shoulder: Point = [x + side * 13, y - 7];
	let isStriking = side < 0;
	return choose<Point[]>(
		[shoulder, [x + side * 21.4, y + 4], [x + side * 17, 52 + step * side]],
		[isHurt, [shoulder, [x + side * 22, y - 2], [x + side * 22, y + 10]]],
		[isTired, [shoulder, [x + side * 22, y + 7], [x + side * 17, 53]]],
		[
			thrust < 0 && isStriking,
			[shoulder, [x - 23, y - 1], [x - 27 + thrust * 4, y + 6 + thrust * 8]],
		],
		[thrust === 1 && isStriking, [shoulder, [x - 14, y + 9], [x + 11, 52]]],
		[thrust > 0 && isStriking, [shoulder, [x - 21, y + 7], [x - 10, 53]]],
	);
}

/** It from the front: its head before its chest, and an arm at each side down to the floor. */
function drawDown(figure: Figure, moment: Moment): void {
	let { isTired, sink, step, thrust } = moment;
	let x = 39 + thrust * 2;
	let y = 34 + sink;
	for (let side of [-1, 1])
		drawLeg(figure, [x + side * 6, y + 10], [39 + side * 8, 56 - Math.max(0, step * side) * 2.4]);
	drawMoss(figure, [
		[x - 9, y - 14, 5],
		[x + 9, y - 14, 5],
		[x, y - 16, 6],
	]);
	figure.draw(ball(x, y - 3, 14.4, 11, "abc"), ball(x, y + 5, 11.6, 9, "abc"));
	drawHide(figure, [x, y + 8], 11);
	drawArm(figure, frontArm([x, y], 1, moment), "abc");
	let isAcross = thrust > 0;
	if (!isAcross) drawArm(figure, frontArm([x, y], -1, moment), "abc");
	drawMoss(figure, [
		[x - 14, y - 11, 4.4],
		[x + 14, y - 11, 4.4],
	]);
	let head: Point = [x, y - 13 + Math.max(0, thrust) * 3 + (isTired ? 5 : 0)];
	figure.head([head[0], head[1] + 6], () => drawHead(figure, head, moment));
	if (isAcross) drawArm(figure, frontArm([x, y], -1, moment), "abc");
}

/** The joints of an arm from the side, the near one or the far one. */
function sideArm([x, y]: Point, isNear: boolean, moment: Moment): Point[] {
	let { isHurt, isTired, step, thrust } = moment;
	let shoulder: Point = [x + 2, y - 7];
	if (!isNear) return [shoulder, [x + 9, y + 5], [x + 14 - step * 2, 51]];
	return choose<Point[]>(
		[shoulder, [x - 4, y + 5], [x + 7 + step * 3, 52]],
		[isHurt, [shoulder, [x - 11, y - 1], [x - 10, y + 11]]],
		[isTired, [shoulder, [x - 2, y + 7], [x + 12, 53]]],
		[thrust < 0, [shoulder, [x - 15, y - 1], [x - 23 + thrust * 4, 52]]],
		[thrust === 1, [shoulder, [x + 12, y + 6], [x + 27, y + 4]]],
		[thrust > 0, [shoulder, [x + 1, y + 9], [x + 16, y + 16]]],
	);
}

/** It from the side: a back like a hill, and the head hanging before it. */
function drawSide(figure: Figure, moment: Moment): void {
	let { isHurt, isTired, sink, step, thrust } = moment;
	let x = 35 + choose(thrust * 3, [isHurt, -2]);
	let y = 34 + sink;
	drawArm(figure, sideArm([x, y], false, moment), "bcc");
	for (let side of [-1, 1])
		drawLeg(
			figure,
			[x - 1 + side * 2, y + 10],
			[34 + side * 4 + step * side * 3 + thrust * side * 1.4, 56 - Math.max(0, step * side) * 2],
		);
	drawMoss(figure, [
		[x - 11, y - 5, 5],
		[x - 9, y - 11, 5.6],
		[x - 2, y - 15, 5.6],
		[x + 4, y - 14, 4],
	]);
	figure.draw(ball(x, y - 3, 12, 11, "abc"), ball(x - 2, y + 5, 10, 8.6, "abc"));
	drawMoss(figure, [
		[x - 7, y - 9, 3.4],
		[x - 9.4, y - 3, 2.6],
	]);
	drawHide(figure, [x - 1, y + 8], 9);
	let head: Point = [x + 12, y - 11 + Math.max(0, thrust) * 2 + (isTired ? 6 : 0)];
	figure.head([head[0] - 4, head[1] + 4], () => drawHead(figure, head, moment));
	drawArm(figure, sideArm([x, y], true, moment), "abc");
}

/** The joints of an arm from behind, the one that strikes on the right of the picture. */
function backArm([x, y]: Point, side: number, moment: Moment): Point[] {
	let mirrored = frontArm([x, y], -side, moment).map(([across, down]): Point => [
		x * 2 - across,
		down,
	]);
	if (side < 0 || moment.thrust === 0 || moment.isHurt) return mirrored;
	let shoulder: Point = [x + 13, y - 7];
	if (moment.thrust < 0) return [shoulder, [x + 21, y + 5], [x + 25, 54 + moment.thrust * 2]];
	return moment.thrust === 1
		? [shoulder, [x + 21, y - 17], [x + 7, y - 29]]
		: [shoulder, [x + 24, y - 12], [x + 21, y - 21]];
}

/** It from behind: the moss that covers its back like a cloak, and the ears past it. */
function drawUp(figure: Figure, moment: Moment): void {
	let { isTired, sink, step, thrust } = moment;
	let x = 39 - thrust * 2;
	let y = 34 + sink;
	let isAway = thrust > 0;
	if (isAway) drawArm(figure, backArm([x, y], 1, moment), "abc");
	let head: Point = [x, y - 14 - Math.max(0, thrust) * 2 + (isTired ? 4 : 0)];
	figure.head([head[0], head[1] + 6], () => drawHead(figure, head, moment));
	for (let side of [-1, 1])
		drawLeg(figure, [x + side * 6, y + 10], [39 + side * 8, 56 - Math.max(0, step * side) * 2.4]);
	figure.draw(ball(x, y - 3, 14.4, 11.4, "abc"), ball(x, y + 5, 11.6, 9, "abc"));
	drawHide(figure, [x, y + 8], 11);
	drawMoss(figure, [
		[x - 5, y + 3, 3.4],
		[x + 6, y + 2, 3],
		[x - 9, y - 4, 4.6],
		[x + 9, y - 4, 4.6],
		[x, y - 2, 5.4],
		[x - 12, y - 10, 4.6],
		[x + 12, y - 10, 4.6],
		[x - 4, y - 9, 5.4],
		[x + 5, y - 9, 5],
	]);
	figure.draw(
		...[
			[3, -3],
			[-6, 1],
		].flatMap(([across, down]) => [
			ball(x + across!, y + down! + 1.6, 1.3, 1.6, "w"),
			ball(x + across!, y + down!, 3, 1.9, "rrR"),
		]),
	);
	drawArm(figure, backArm([x, y], -1, moment), "abc");
	if (!isAway) drawArm(figure, backArm([x, y], 1, moment), "abc");
}

/** Draws it in a moment. */
function drawTroll(moment: Moment): Figure {
	let figure = new Figure(FRAME.width, FRAME.height);
	({ down: drawDown, side: drawSide, up: drawUp })[moment.view](figure, moment);
	return figure;
}

/** The Troll. */
export const TROLL: StyleCreature = {
	head: 48,
	drawing: {
		...FRAME,
		feet: FEET,
		shadow: 2,
		rest: "side",
		draw: drawTroll,
		palettes: coatsOf({
			a: "#a8c0d0",
			b: "#6c88a4",
			c: "#40546f",
			d: "#a8cc58",
			e: "#68943c",
			f: "#3c5c34",
			h: "#a07850",
			H: "#745038",
			r: "#e0c890",
			R: "#94744c",
			n: "#88809c",
			N: "#6c6284",
			k: "#301c34",
			y: "#d8ec88",
			x: "#ffe060",
		}),
	},
};
