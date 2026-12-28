/**
 * The Manticore: a stout red lion with the face of an old man, wings folded on its back, and a thick tail that ends
 * in three spines, which it turns over its own head to point with.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Moment } from "../../creatures/creature";
import type { Point } from "../../creatures/figure";
import type { StyleCreature } from "../look";

import { coatsOf } from "../../creatures/creature";
import {
	ball,
	choose,
	curve,
	Figure,
	flat,
	limb,
	pixels,
	reach,
	shaped,
} from "../../creatures/figure";

/** The size of its drawing, and the place of its feet. */
const FRAME = { width: 76, height: 60 } as const;
const FEET: Point = [38, 53];

/** The place at a share of the way between two others. */
function between([x, y]: Point, [toX, toY]: Point, share: number): Point {
	return [x + (toX - x) * share, y + (toY - y) * share];
}

/** A broad paw of three toes with a line between them, turned forwards from its side. */
function drawPaw(figure: Figure, [x, y]: Point, isSide: boolean, tones: string): void {
	let toes = isSide ? [-1.6, 1.8, 4.6] : [-3.8, 3.8, 0];
	figure.draw(
		ball(x, y - 0.8, 4.4, 2.8, tones),
		...toes.map((across) => ball(x + across, y + 0.4, 2.7, 2.2, tones)),
	);
	for (let across of isSide ? [0.4, 3.4] : [-2, 1])
		figure.mark(ball(Math.round(x + across) + 0.5, Math.round(y) + 1, 0.6, 1.1, "o"));
}

/** A foreleg from its side: the shoulder, an elbow bent backwards, the forearm and a thin wrist. */
function drawForeleg(figure: Figure, hip: Point, foot: Point, tones: string): void {
	let elbow = between(hip, foot, 0.45);
	let wrist: Point = [foot[0] - 0.6, foot[1] - 3.4];
	figure.draw(
		shaped(
			[hip, [elbow[0] - 2.6, elbow[1]], between(elbow, wrist, 0.5), wrist],
			[6, 3.6, 3.8, 2.3],
			tones,
		),
	);
	drawPaw(figure, foot, true, tones);
}

/** A hind leg from its side: a round haunch, the knee ahead, the hock bent backwards and the paw. */
function drawHindleg(figure: Figure, hip: Point, foot: Point, tones: string): void {
	let knee: Point = [(hip[0] + foot[0]) / 2 + 3, hip[1] + 4.4];
	let hock: Point = [foot[0] - 4, foot[1] - 5];
	figure.draw(
		ball(hip[0], hip[1] - 1, 7, 6.6, tones),
		shaped([hip, knee, hock, [foot[0] - 1.4, foot[1] - 1]], [6, 4.2, 2.2, 2.2], tones),
	);
	drawPaw(figure, foot, true, tones);
}

/** A leg from the front or from behind, bowed outwards at the elbow and thin over the paw. */
function drawLeg(figure: Figure, hip: Point, foot: Point, tones: string, side: number): void {
	let elbow: Point = [(hip[0] + foot[0]) / 2 + side * 1.6, (hip[1] + foot[1]) / 2 - 1];
	figure.draw(shaped([hip, elbow, [foot[0], foot[1] - 2.6]], [5.8, 4.4, 2.6], tones));
	drawPaw(figure, foot, false, tones);
}

/**
 * Its tail: knots that shrink from the root to its end, and there a dark bulb with three broad spines that spread towards
 * where it points.
 */
function drawTail(
	figure: Figure,
	places: ReadonlyArray<Point>,
	angle: number,
	{ isTired, thrust }: Moment,
): void {
	let end = places.at(-1)!;
	let spread = choose(52, [isTired, 36], [thrust !== 0, 58]);
	let path = curve(places).filter(
		(_, index, { length }) => index % 2 === 0 || index === length - 1,
	);
	let radii = path.map(
		(_, index) => 4.8 - (2.6 * index) / (path.length - 1) + (index % 2 === 0 ? 0.7 : -0.7),
	);
	figure.draw(shaped(path, radii, "abc"));
	figure.draw(
		...[-1, 1, 0].map((index) => {
			let turn = angle + index * spread;
			return flat(
				[reach(end, turn - 80, 3.2), reach(end, turn, 12.4), reach(end, turn + 80, 3.2)],
				index > 0 ? "I" : "i",
			);
		}),
	);
	figure.draw(ball(...end, 4.8, 4.6, "Mmm"));
}

/** A folded wing: one leaf of skin with two points under a thick bone. */
function drawWing(figure: Figure, [x, y]: Point, wide: number, lift: number): void {
	figure.draw(
		flat(
			[
				[x, y],
				[x + wide * 5, y - 10 - lift],
				[x + wide * 17, y - 5 - lift],
				[x + wide * 18, y + 5 - lift * 0.4],
				[x + wide * 11, y + 1],
				[x + wide * 8, y + 7],
			],
			"e",
		),
	);
	figure.draw(
		limb(
			[
				[x, y],
				[x + wide * 5, y - 10 - lift],
				[x + wide * 17, y - 5 - lift],
			],
			1.9,
			1.3,
			"d",
		),
	);
}

/** Its mane: a round mass with nine thick locks. */
function drawMane(figure: Figure, [x, y]: Point): void {
	let corners = Array.from({ length: 18 }, (_, index): Point =>
		reach([x, y], index * 20, index % 2 === 0 ? 13 : 10.6),
	);
	figure.draw(flat(corners, "m"));
	figure.mark(
		limb(
			[
				[x - 7, y - 3],
				[x - 2, y - 7.6],
			],
			1.6,
			1.2,
			"M",
		),
	);
}

/** Its face: broad and pale, with frowning eyes, a large nose and a beard that is a single point. */
function drawFace(figure: Figure, [x, y]: Point, moment: Moment): void {
	let { isHurt, isTired, thrust, view } = moment;
	let isSide = view === "side";
	let front = isSide ? 3.4 : 0;
	figure.draw(ball(x + front, y, 7.8, 6.8, "sS"));
	let isShut = isHurt || isTired;
	let left = isShut ? ["....", "oooo"] : ["oo..", "xxoo", "xxx."];
	let right = left.map((row) => Array.from(row).reverse().join(""));
	let top = Math.round(y - 2.6);
	if (!isSide) figure.mark(pixels(left, Math.round(x - 6), top));
	figure.mark(pixels(right, Math.round(x + (isSide ? 5 : 2)), top));
	figure.draw(
		flat(
			[
				[x + front - 7, y + 3],
				[x + front, y + 4.6],
				[x + front + 7, y + 3],
				[x + front + 4, y + 10],
				[x + front, y + 14],
				[x + front - 4, y + 10],
			],
			"W",
		),
	);
	if (thrust > 0 || isShut) figure.mark(ball(x + front * 1.4, y + 6.4, 2.8, 1.8, "r"));
	figure.draw(ball(x + front * 2.2, y + 2, 2.4, 2.2, "s"));
}

/** Where its tail is: up at rest, over its head when it points, and on the floor when it is tired. */
function tipOf(
	{ isHurt, isTired, thrust }: Moment,
	rest: Point,
	pointing: Point,
	hurt: Point,
	tired: Point,
): Point {
	return choose(rest, [isHurt, hurt], [isTired, tired], [thrust !== 0, pointing]);
}

/** It from its side, facing right. */
function drawSide(figure: Figure, moment: Moment): void {
	let { frame, isHurt, isTired, pose, sink, step, thrust } = moment;
	let gather = isHurt ? 0 : Math.max(0, -thrust);
	let far = Math.max(0, thrust) * 2;
	let [x, y] = [37 + (isHurt ? -2 : thrust * 2), 34 + sink + gather];
	let sway = step + (pose === "idle" ? frame : 0);
	let hind = (stride: number, tones: string, at: number): void =>
		drawHindleg(
			figure,
			[x - 9 + at, y + 4],
			[27 + at + stride * 4, 51 - Math.max(0, stride) * 1.6],
			tones,
		);
	let fore = (stride: number, tones: string, at: number): void =>
		drawForeleg(
			figure,
			[x + 10 + at, y + 4],
			[48 + at + stride * 4 + far, 51 - Math.max(0, stride) * 1.6],
			tones,
		);
	hind(-step, "bc", 3);
	fore(step, "bc", 3);
	let tip = tipOf(
		moment,
		[x - 20 + sway, y - 20],
		[x - 4 + far * 2, y - 24 + frame],
		[x - 27, y - 13],
		[x - 26, y + 8],
	);
	let bend: Point = isTired ? [x - 22, y - 3] : [x - 23 - gather, y - 8 - gather * 4];
	drawTail(
		figure,
		[[x - 13, y - 1], bend, tip],
		choose(-10, [isHurt, -60], [isTired, 210], [thrust !== 0, 100]),
		moment,
	);
	figure.draw(
		limb(
			[
				[x - 9, y],
				[x + 9, y - 1],
			],
			8.4,
			9.2,
			"abc",
		),
	);
	hind(step, "abc", 0);
	fore(-step, "abc", 0);
	drawWing(figure, [x + 5, y - 3], -1, gather * 2 + (isHurt ? 4 : 0));
	let head: Point = [x + 15 + (isHurt ? -1 : 0), y - 9 + (isTired ? 5 : 0) + gather * 2];
	figure.head([head[0] - 5, head[1] + 6], () => {
		drawMane(figure, [head[0] - 1.6, head[1]]);
		drawFace(figure, head, moment);
	});
}

/** It from the front, its tail over its head. */
function drawDown(figure: Figure, moment: Moment): void {
	let { frame, isHurt, isTired, pose, sink, step, thrust } = moment;
	let gather = isHurt ? 0 : Math.max(0, -thrust);
	let [x, y] = [38, 35 + sink + gather];
	let sway = step + (pose === "idle" ? frame : 0);
	let tip = tipOf(
		moment,
		[x + 16 + sway, 14],
		[x + 2, 1 + frame + Math.max(0, thrust) * 4],
		[x + 21, 20],
		[x + 23, 40],
	);
	drawTail(
		figure,
		[[x + 5, y - 2], [x + 17, y - 8], tip],
		choose(14, [isTired, 150], [isHurt, 60], [thrust !== 0, 180]),
		moment,
	);
	for (let side of [-1, 1])
		drawLeg(figure, [x + side * 8, y + 3], [x + side * 11 - 0.6, 48], "bc", side);
	for (let side of [-1, 1])
		drawWing(figure, [x + side * 7, y - 3], side * 0.8, gather * 3 + (isHurt ? 3 : 0));
	figure.draw(ball(x, y, 11.6, 9.6, "abc"));
	for (let side of [-1, 1])
		drawLeg(
			figure,
			[x + side * 6, y + 5],
			[x + side * (6 + Math.max(0, thrust) * 2) - 0.6, 51 - Math.max(0, step * side) * 2],
			"abc",
			side,
		);
	let head: Point = [x, y - 9 + (isTired ? 4 : 0) + gather];
	figure.head([x, head[1] + 7], () => {
		drawMane(figure, head);
		drawFace(figure, head, moment);
	});
}

/** It from behind: the wings folded over its back and the tail between them, up to its spines. */
function drawUp(figure: Figure, moment: Moment): void {
	let { frame, isHurt, isTired, pose, sink, step, thrust } = moment;
	let gather = isHurt ? 0 : Math.max(0, -thrust);
	let [x, y] = [38, 36 + sink + gather];
	let head: Point = [x, y - 12 + (isTired ? 3 : 0)];
	figure.head([x, head[1] + 7], () => drawMane(figure, head));
	figure.draw(ball(x, y, 11.8, 11, "abc"));
	for (let side of [-1, 1])
		drawLeg(
			figure,
			[x + side * 7, y + 5],
			[x + side * 8 - 0.6, 51 - Math.max(0, step * side) * 2],
			"abc",
			side,
		);
	for (let side of [-1, 1])
		drawWing(figure, [x + side * 3, y - 3], side * 0.8, gather * 3 + (isHurt ? 3 : 0));
	let sway = step + (pose === "idle" ? frame : 0);
	let tip = tipOf(
		moment,
		[x + 14 + sway, y - 14],
		[x + 1, y - 24 + frame - Math.max(0, thrust) * 3],
		[x + 18, y - 6],
		[x + 19, y + 9],
	);
	drawTail(
		figure,
		[[x, y + 6], [x + 10, y - 1], tip],
		choose(14, [isTired, 120], [isHurt, 60], [thrust !== 0, 0]),
		moment,
	);
}

/** Draws it in a moment. */
function drawManticore(moment: Moment): Figure {
	let figure = new Figure(FRAME.width, FRAME.height);
	let draw = { down: drawDown, side: drawSide, up: drawUp }[moment.view];
	draw(figure, moment);
	return figure;
}

/** The Manticore. */
export const MANTICORE: StyleCreature = {
	head: 36,
	drawing: {
		...FRAME,
		feet: FEET,
		shadow: 1.8,
		rest: "back",
		draw: drawManticore,
		palettes: coatsOf({
			a: "#ff9c60",
			b: "#dc5838",
			c: "#8c2c30",
			d: "#b888e0",
			e: "#7848a8",
			f: "#482c70",
			W: "#f8ecdc",
			m: "#702c44",
			M: "#b05c6c",
			s: "#ffdcb0",
			S: "#d89c78",
			i: "#fff8dc",
			I: "#dcb888",
			r: "#a82840",
			x: "#ffe040",
		}),
	},
};
