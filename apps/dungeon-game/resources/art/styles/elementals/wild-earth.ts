/**
 * The wild elemental of earth: a mound of soil and boulders that rises from the heap it drags, with moss and
 * roots on its back, heavy fists of rock, horns and a dark hollow where its heart would be.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Moment } from "../../creatures/creature";
import type { Point, Shape } from "../../creatures/figure";
import type { StyleCreature } from "../look";

import { coatsOf } from "../../creatures/creature";
import { handOf } from "../../creatures/elementals/gesture";
import { drawGaze, drawHollow, drawHorns, WILD_SIGN } from "../../creatures/elementals/wild";
import { ball, choose, curve, Figure, flat, limb, pixels, shaped } from "../../creatures/figure";

/** A boulder with its lit and its dark face. */
function boulder(x: number, y: number, size: number): Shape[] {
	return [
		flat(
			[
				[x - size, y + size * 0.3],
				[x - size * 0.6, y - size * 0.8],
				[x + size * 0.4, y - size],
				[x + size, y - size * 0.1],
				[x + size * 0.7, y + size * 0.8],
				[x - size * 0.5, y + size * 0.9],
			],
			"t",
		),
		flat(
			[
				[x - size, y + size * 0.3],
				[x - size * 0.6, y - size * 0.8],
				[x + size * 0.4, y - size],
				[x, y - size * 0.2],
			],
			"s",
		),
		flat(
			[
				[x + size, y - size * 0.1],
				[x + size * 0.7, y + size * 0.8],
				[x - size * 0.5, y + size * 0.9],
				[x + size * 0.2, y + size * 0.3],
			],
			"u",
		),
	];
}

/** A root that lies over the soil. */
function root(places: ReadonlyArray<Point>): Shape {
	return limb(curve(places), 1, 0.4, "r");
}

/** The heap it rises from, which stays behind as it moves and closes under it again. */
function drawHeap(figure: Figure, [x, floor]: Point, drag: number, step: number): void {
	figure.draw(
		ball(x + drag * 1.8, floor - 1.8, 19, 3.6, "bc"),
		ball(x + drag, floor - 5, 14, 6.4, "bc"),
		ball(x - 15 + drag - step, floor - 2, 5, 3, "bc"),
		ball(x + 15 + drag * 0.6 - step, floor - 1.8, 4.4, 2.6, "bc"),
	);
}

/** The soil that closes ahead of its trunk, with the stones it carries along. */
function drawLip(figure: Figure, [x, floor]: Point, drag: number, step: number): void {
	figure.draw(
		ball(x - 8 + drag, floor - 2.4, 7.4, 3.8, "bc"),
		ball(x + 7 + drag * 0.6, floor - 2.6, 8.4, 4, "bc"),
		ball(x + drag, floor - 1.4, 10, 3.2, "bc"),
	);
	figure.draw(...boulder(x + 11 + drag * 0.6 - step, floor - 2.6, 3.4));
	figure.draw(...boulder(x - 13 + drag - step, floor - 1.8, 2.6));
	figure.mark(pixels(["a..", "..a"], x - 6 + drag, floor - 4), pixels(["a"], x + 4, floor - 4));
}

/** What is left of it: a heap of soil with its horns among the stones. */
function drawRemains(figure: Figure, x: number, floor: number): Figure {
	drawHeap(figure, [x, floor], 0, 0);
	figure.draw(...boulder(x - 2, floor - 8, 4.6));
	drawLip(figure, [x, floor], 0, 0);
	figure.draw(
		shaped(
			curve([
				[x + 4, floor - 7],
				[x + 8, floor - 9],
				[x + 9, floor - 13],
			]),
			[2.2, 2.2, 2.1, 2, 1.8, 1.5, 1.1, 0.7, 0.3],
			"hH",
		),
	);
	figure.mark(
		limb(
			[
				[x - 12, floor - 6],
				[x - 7, floor - 8],
			],
			1.4,
			1,
			"mM",
		),
		root([
			[x + 1, floor - 3],
			[x + 5, floor - 5],
			[x + 10, floor - 1],
		]),
	);
	return figure;
}

/** Where a fist is from its shoulder: both go up together over its head and come down on the floor ahead. */
function fistOf(moment: Moment, side: number, fall: number): Point {
	let { isHurt, thrust, view } = moment;
	let isSide = view === "side";
	let high: Point = isSide ? [side * 3.4 - 3, -21] : [side * -4, -21];
	let low = choose<Point>(
		[side * -4, fall],
		[isSide, [13 + side * 3, fall]],
		[view === "up", [side * 6, 3]],
	);
	if (isHurt || thrust === 0) {
		let [across, down] = handOf(moment, side);
		return isSide ? [across * 1.4 + 4, down + 5] : [across * 0.9 + side, down + 5];
	}
	if (thrust < 0) return [high[0] * -thrust, high[1] * -thrust];
	let landed = (thrust - 0.4) / 0.6;
	return [high[0] + (low[0] - high[0]) * landed, high[1] + (low[1] - high[1]) * landed];
}

/** An arm of soil that swells over its elbow, with a boulder for a fist. */
function drawArm(figure: Figure, from: Point, [dx, dy]: Point, bend: number): void {
	let to: Point = [from[0] + dx, from[1] + dy];
	let elbow: Point = [from[0] + dx * 0.45 + bend, from[1] + dy * 0.45];
	let wrist: Point = [from[0] + dx * 0.8 + bend * 0.5, from[1] + dy * 0.8];
	figure.draw(shaped([from, elbow, wrist, to], [4.8, 2.8, 4.8, 3], "abc"));
	figure.draw(...boulder(to[0], to[1], 5.4));
	figure.mark(
		limb(
			[
				[to[0] - 1, to[1] + 1.4],
				[to[0] - 0.4, to[1] + 4],
			],
			0.5,
			0.5,
			"u",
		),
	);
}

/** The clods that jump where its fists land. */
function drawClods(figure: Figure, places: ReadonlyArray<Point>): void {
	for (let [x, y] of places) figure.draw(ball(x, y, 1.4, 1.3, "bc"));
}

/** Its trunk from the front: soil between two shoulders of stone, open in the middle. */
function drawFront(figure: Figure, [x, y]: Point, moment: Moment): void {
	figure.draw(
		ball(x, y + 5, 12.4, 12, "abc"),
		ball(x - 9, y - 3, 6.6, 6.4, "abc"),
		ball(x + 9, y - 3, 6.6, 6.4, "bc"),
	);
	figure.draw(...boulder(x - 10, y - 6.4, 4.8));
	figure.draw(...boulder(x + 10, y - 6.4, 4.4));
	figure.mark(
		limb(
			[
				[x - 14, y - 10],
				[x - 8, y - 11],
			],
			1.5,
			1.1,
			"mM",
		),
		limb(
			[
				[x + 8, y - 10.6],
				[x + 13, y - 9],
			],
			1.3,
			1,
			"mM",
		),
		root([
			[x - 11, y + 2],
			[x - 7, y + 7],
			[x - 8, y + 14],
		]),
		root([
			[x + 10, y + 3],
			[x + 7, y + 8],
			[x + 9, y + 13],
		]),
	);
	drawHollow(figure, [x, y + 4], 4, moment);
}

/** Its trunk from behind: a hill with stones, moss that runs down from its shoulders, and roots. */
function drawBack(figure: Figure, [x, y]: Point): void {
	figure.draw(
		ball(x, y + 5, 12.4, 12, "abc"),
		ball(x - 9, y - 3, 6.6, 6.4, "abc"),
		ball(x + 9, y - 3, 6.6, 6.4, "bc"),
		ball(x, y - 4, 9, 7, "abc"),
	);
	figure.draw(...boulder(x + 6, y + 1, 5));
	figure.draw(...boulder(x - 8, y + 5.4, 3.6));
	figure.draw(
		ball(x - 6, y - 6.6, 6.4, 3.6, "mM"),
		ball(x + 3, y - 8, 6, 3, "mM"),
		limb(
			[
				[x - 7, y - 5],
				[x - 8, y - 0.6],
			],
			2,
			0.8,
			"mM",
		),
		limb(
			[
				[x - 1, y - 6],
				[x - 1, y + 0.6],
			],
			2,
			0.7,
			"mM",
		),
	);
	figure.mark(
		root([
			[x - 2, y + 1],
			[x - 1, y + 7],
			[x - 5, y + 14],
		]),
		root([
			[x - 1, y + 6],
			[x + 3, y + 10],
			[x + 2, y + 15],
		]),
	);
}

/** Its trunk from the side: the hump with its garden goes behind, and the hollow opens ahead. */
function drawSide(figure: Figure, [x, y]: Point, moment: Moment): void {
	figure.draw(
		ball(x - 2, y + 6, 12, 12, "abc"),
		ball(x - 5, y - 2, 9.4, 9, "abc"),
		ball(x + 3, y - 1, 6, 7, "bc"),
	);
	figure.draw(...boulder(x - 10, y + 5, 4.6));
	figure.draw(
		limb(
			[
				[x - 12, y - 5],
				[x - 8, y - 10],
				[x - 1, y - 11],
			],
			2,
			2.4,
			"mM",
		),
		limb(
			[
				[x - 7, y - 9],
				[x - 6.4, y - 4],
			],
			1.8,
			0.7,
			"mM",
		),
	);
	figure.mark(
		root([
			[x - 3, y + 4],
			[x - 4, y + 9],
			[x - 8, y + 14],
		]),
	);
	drawHollow(figure, [x + 4.6, y + 4], 3, moment);
}

/** Its head: a boulder sunk between its shoulders, with a brow that hangs over its eyes. */
function drawHead(figure: Figure, [x, y]: Point, moment: Moment): void {
	let { thrust, view } = moment;
	let front = view === "side" ? 2 : 0;
	drawHorns(figure, [x, y - 3], 4.6, view);
	figure.draw(ball(x, y, 7.2, 6.2, "stu"), ball(x + front, y + 3, 5.8, 3.6, "tu"));
	if (view === "up") {
		figure.draw(ball(x - 1, y - 3.4, 5.4, 2.8, "mM"));
		figure.mark(
			limb(
				[
					[x + 2, y],
					[x + 4, y + 3],
				],
				0.5,
				0.5,
				"u",
			),
		);
		return;
	}
	figure.mark(
		ball(x + front, y + 1.4, 5.4, 2.4, "N"),
		limb(
			[
				[x - 6 + front, y - 1.4],
				[x + front, y - 0.4],
				[x + 6 + front, y - 1.4],
			],
			0.9,
			0.9,
			"s",
		),
	);
	drawGaze(figure, [x + front * 0.8, y], moment);
	let jaw = thrust === 0 ? ["u.uu.u"] : ["NNNNNN", ".NNNN."];
	figure.mark(pixels(jaw, x - 3 + front, y + 4));
}

/** Draws it in a moment. */
function drawEarth(moment: Moment): Figure {
	let { frame, isHurt, isTired, pose, sink, step, thrust, view } = moment;
	let figure = new Figure(56, 50);
	let [x, floor] = [28, 46];
	if (pose === "fall" && frame === 1) return drawRemains(figure, x, floor);
	let isSide = view === "side";
	let blow = Math.max(0, thrust);
	let lean = isSide ? choose(blow * 4 + Math.min(0, thrust) * 2, [isHurt, -3]) : 0;
	let chest: Point = [x + lean, 26 + sink + blow * 3 + (isTired ? 2 : 0)];
	let drag = isSide ? -1.6 - Math.abs(step) * 1.6 : step * 0.8;
	drawHeap(figure, [x, floor], drag, step);

	let arm = (side: number): void => {
		let from: Point = [chest[0] + (isSide ? side * 2 : side * 13), chest[1] - 3];
		drawArm(
			figure,
			from,
			fistOf(moment, side, floor - 5 - from[1]),
			isSide ? choose(-1.6, [thrust < 0, 3.4]) : side * 2.4,
		);
	};
	let isBehind = view === "up" || thrust < 0;
	if (isSide) arm(-1);
	else if (isBehind) for (let side of [-1, 1]) arm(side);
	if (isSide) drawSide(figure, chest, moment);
	else if (view === "up") drawBack(figure, chest);
	else drawFront(figure, chest, moment);
	drawLip(figure, [x, floor], drag, step);
	let head: Point = [chest[0] + (isSide ? 6 : 0), chest[1] - 8 + (isTired ? 2 : 0)];
	figure.head([head[0], head[1] + 5], () => drawHead(figure, head, moment));
	if (isSide) arm(1);
	else if (!isBehind) for (let side of [-1, 1]) arm(side);
	if (thrust === 1 && view === "down")
		drawClods(figure, [
			[x - 17, floor - 6],
			[x + 18, floor - 8],
			[x, floor - 3],
		]);
	if (thrust === 1 && isSide)
		drawClods(figure, [
			[x + 27, floor - 9],
			[x + 11, floor - 2],
		]);
	return figure;
}

/** The wild elemental of earth. */
export const WILD_EARTH: StyleCreature = {
	head: 34,
	drawing: {
		width: 56,
		height: 50,
		feet: [28, 46],
		shadow: 1.8,
		rest: null,
		draw: drawEarth,
		palettes: coatsOf({
			...WILD_SIGN,
			a: "#a87c50",
			b: "#704c34",
			c: "#442c26",
			s: "#a8a08c",
			t: "#706a64",
			u: "#443e44",
			m: "#88a840",
			M: "#4c6c30",
			r: "#c8a468",
			x: "#ff5040",
		}),
	},
};
