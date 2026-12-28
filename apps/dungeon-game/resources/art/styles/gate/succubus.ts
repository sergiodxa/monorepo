/**
 * The Succubus: a demon traveller with a mane of magenta hair down to her belt, curved horns and a sly smile, in dark
 * travelling clothes and high boots. The gem at her neck lights when she draws the strength out of somebody.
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
const FRAME = { width: 68, height: 58 } as const;
const FEET: Point = [34, 50];

/** A bat wing, one sail with two points under its bone: half open at 0 and wide at 1. */
function drawWing(figure: Figure, [x, y]: Point, side: number, open: number): void {
	let wrist: Point = [x + side * (10 + open * 5), y - 9 - open * 5];
	let tip: Point = [x + side * (18 + open * 9), y - 3 - open * 5];
	figure.draw(
		flat(
			[
				[x, y - 2],
				wrist,
				tip,
				[x + side * (16 + open * 7), y + 8],
				[x + side * (11 + open * 5), y + 5],
				[x + side * (7 + open * 3), y + 11],
				[x, y + 5],
			],
			"e",
		),
	);
	figure.draw(limb([[x, y], wrist, tip], 1.8, 1.2, "d"));
}

/** Her tail, thin as a rope, with a broad spade at its end. */
function drawTail(figure: Figure, places: ReadonlyArray<Point>): void {
	let [x, y] = places.at(-1)!;
	figure.draw(limb(curve(places), 1.3, 1, "d"));
	figure.draw(
		flat(
			[
				[x, y - 7],
				[x + 4.6, y - 0.6],
				[x + 1, y + 0.8],
				[x - 1, y + 0.8],
				[x - 4.6, y - 0.6],
			],
			"e",
		),
	);
}

/** Her legs: trousers that follow the thigh and the knee into high boots, whose cuff opens over the calf. */
function drawLegs(figure: Figure, [x, y]: Point, { step, view }: Moment): void {
	let isSide = view === "side";
	for (let side of [-1, 1]) {
		let stride = step * side;
		let foot: Point = [
			x + side * (isSide ? 1.4 : 3.8) + (isSide ? stride * 3 : 0),
			FEET[1] - 0.6 - Math.max(0, stride) * 1.6,
		];
		let knee: Point = [x + side * (isSide ? 1 : 3.4) + (isSide ? 1 : 0), y + 11.6];
		figure.draw(
			shaped([[x + side * (isSide ? 0.6 : 3), y + 6.6], knee, foot], [3.6, 2.4, 1.6], "abc"),
		);
		let [toe, heel] = isSide ? [5.4, -2] : [2.8, -2.8];
		figure.draw(
			flat(
				[
					[foot[0] - 3.8, foot[1] - 7],
					[foot[0] + 3.8, foot[1] - 7],
					[foot[0] + 2.2, foot[1] - 4.2],
					[foot[0] + 1.8, foot[1] - 2],
					[foot[0] + toe, foot[1]],
					[foot[0] + toe, foot[1] + 1.4],
					[foot[0] + heel, foot[1] + 1.4],
					[foot[0] - 1.8, foot[1] - 2],
					[foot[0] - 2.2, foot[1] - 4.2],
				],
				"k",
			),
			flat(
				[
					[foot[0] - 2.6, foot[1] - 5],
					[foot[0] + 2.6, foot[1] - 5],
					[foot[0] + 2.2, foot[1] - 4],
					[foot[0] - 2.2, foot[1] - 4],
				],
				"K",
			),
		);
	}
}

/** Her body: a straight jacket and a belt. */
function drawTorso(figure: Figure, [x, y]: Point, isSide: boolean): void {
	let wide = isSide ? 4.6 : 5.8;
	figure.draw(
		limb(
			[
				[x, y],
				[x, y + 3.6],
			],
			wide,
			wide,
			"abc",
		),
	);
	figure.draw(
		limb(
			[
				[x - wide + 1, y + 5.2],
				[x + wide - 1, y + 5.2],
			],
			1.2,
			1.2,
			"d",
		),
	);
}

/** Her short cape, from the collar to the shoulders, and the gem that closes it, which lights as she drains. */
function drawCape(figure: Figure, [x, y]: Point, { isHurt, thrust, view }: Moment): void {
	let isSide = view === "side";
	let wide = isSide ? 6 : 8.4;
	figure.draw(
		flat(
			[
				[x - wide + 3, y - 6],
				[x + wide - 3, y - 6],
				[x + wide, y + 1],
				[x + wide * 0.4, y + 2.4],
				[x, y + 1],
				[x - wide * 0.4, y + 2.4],
				[x - wide, y + 1],
			],
			"d",
		),
	);
	if (view === "up") return;
	let gem: Point = [x + (isSide ? 3.4 : 0), y - 1.6];
	let isLit = thrust !== 0 && !isHurt;
	figure.draw(ball(...gem, isLit ? 2.8 : 2.2, isLit ? 2.8 : 2.4, isLit ? "wL" : "Ll"));
}

/** The place at a share of the way between two others. */
function between([x, y]: Point, [toX, toY]: Point, share: number): Point {
	return [x + (toX - x) * share, y + (toY - y) * share];
}

/** Her arm: a puffed shoulder, a bent elbow and a glove with a wide cuff, whose fingers stay together. */
function drawArm(figure: Figure, from: Point, hand: Point, bend: Point): void {
	let middle = between(from, hand, 0.46);
	let elbow: Point = [middle[0] + bend[0], middle[1] + bend[1]];
	let angle = (Math.atan2(hand[0] - elbow[0], elbow[1] - hand[1]) * 180) / Math.PI;
	let at = (along: number, across: number): Point =>
		reach(reach(hand, angle, along), angle + 90, across);
	figure.draw(shaped([from, elbow, hand], [3.2, 1.6, 1.8], "abc"));
	figure.draw(
		flat(
			[
				at(-4, -2.9),
				at(-1.2, -1.5),
				at(0.6, -2.6),
				at(3.4, -1.6),
				at(3.4, 1.6),
				at(0.6, 2.6),
				at(-1.2, 1.5),
				at(-4, 2.9),
			],
			"k",
		),
	);
}

/** The pale light in her palm, small as it gathers and large once it comes back. */
function drawLight(figure: Figure, [x, y]: Point, { frame, thrust }: Moment): void {
	let size = thrust > 0 ? 3.4 : 2.4 + frame;
	figure.mark(
		ball(x, y, size + 1.6, size + 1.6, "l"),
		ball(x, y, size, size, "L"),
		ball(x, y, size * 0.5, size * 0.5, "w"),
	);
}

/** Where the hand that drains is: open towards somebody, or back against her chest. */
function drainAt([x, y]: Point, { frame, thrust, view }: Moment): Point {
	if (view === "side") return thrust > 0 ? [x + 9 - frame * 2, y + 1] : [x + 14, y - 1];
	if (view === "up") return thrust > 0 ? [x + 12 - frame, y + 1] : [x + 16, y - 11];
	return thrust > 0 ? [x - 4 + frame, y + 3] : [x - 10, y + 6];
}

/** Both arms: one rests, and the other does the draining. */
function drawArms(figure: Figure, [x, y]: Point, moment: Moment): void {
	let { isHurt, isTired, step, thrust, view } = moment;
	let isSide = view === "side";
	let turn = view === "up" ? 1 : -1;
	let restOf = (side: number): Point => {
		if (isSide) return [x + (isHurt ? 8 : 1) + step * 2, y + choose(7, [isHurt, 0], [isTired, 9])];
		return [x + side * (isHurt ? 11 : 8.4), y + choose(7 + step * side, [isHurt, 0], [isTired, 9])];
	};
	if (!isSide) drawArm(figure, [x - turn * 5.4, y], restOf(-turn), [-turn * 2.4, -0.4]);
	let isDraining = thrust !== 0 && !isHurt;
	let hand = isDraining ? drainAt([x, y], moment) : restOf(turn);
	drawArm(
		figure,
		isSide ? [x, y] : [x + turn * 5.4, y],
		hand,
		isSide ? [isDraining ? -0.4 : -2.4, isDraining ? 2 : 0] : [turn * 2.4, isDraining ? 1.6 : -0.4],
	);
	if (isDraining)
		drawLight(
			figure,
			[hand[0] + (isSide ? 2.6 : 0), hand[1] + (view === "down" ? 1.6 : -2)],
			moment,
		);
}

/** The hair that falls behind her in broad locks, and swings against her steps. */
function drawHair(figure: Figure, [x, y]: Point, { frame, step, thrust, view }: Moment): void {
	let sway = step * 1.4 + (frame % 2) * 0.6;
	if (view === "side") {
		let back = thrust > 0 ? 2 : 0;
		figure.draw(
			flat(
				[
					[x + 3, y - 8],
					[x - 6, y - 7.6],
					[x - 10, y - 1],
					[x - 10 - back, y + 9],
					[x - 13 - sway - back, y + 17],
					[x - 7 - sway, y + 15.4],
					[x - 5 - sway, y + 19],
					[x - 1, y + 12],
					[x, y],
				],
				"m",
			),
		);
		return;
	}
	figure.draw(
		flat(
			[
				[x - 6, y - 7.6],
				[x + 6, y - 7.6],
				[x + 10, y],
				[x + 10.4, y + 9],
				[x + 13 - sway, y + 16.6],
				[x + 7 - sway, y + 15],
				[x + 4 - sway, y + 19],
				[x - sway, y + 15.6],
				[x - 4 - sway, y + 19],
				[x - 7 - sway, y + 15],
				[x - 13 - sway, y + 16.6],
				[x - 10.4, y + 9],
				[x - 10, y],
			],
			"m",
		),
	);
}

/** One of her horns, thick at the temple and curved up. */
function drawHorn(figure: Figure, [x, y]: Point, side: number): void {
	figure.draw(
		limb(
			curve([
				[x, y],
				[x + side * 5, y - 2],
				[x + side * 5.4, y - 7],
				[x + side * 2, y - 10],
			]),
			2.3,
			0.8,
			"iI",
		),
	);
}

/** Her face: two sharp eyes and a smile that goes up on one side. */
function drawFace(figure: Figure, [x, y]: Point, moment: Moment): void {
	let { isHurt, isTired, thrust, view } = moment;
	let isSide = view === "side";
	let isShut = isHurt || isTired;
	let left = isShut ? ["....", "oooo"] : ["ooo.", ".xxo", ".xx."];
	let top = Math.round(y);
	if (!isSide) figure.mark(pixels(left, Math.round(x - 6), top));
	figure.mark(
		pixels(
			left.map((row) => Array.from(row).reverse().join("")),
			Math.round(x + 2),
			top,
		),
	);
	let mouth = Math.round(x + (isSide ? 4 : -2));
	let smile = isShut || thrust > 0 ? [".oo.", ".oo."] : ["...o", "ooo."];
	figure.mark(pixels(smile, mouth, Math.round(y + 4)));
}

/** Her head, large, with a fringe swept to one side. */
function drawHead(figure: Figure, [x, y]: Point, moment: Moment): void {
	let isSide = moment.view === "side";
	if (moment.view === "up") {
		drawHair(figure, [x, y], moment);
		figure.draw(ball(x, y - 1, 9.4, 8.6, "nmm"));
		for (let side of [-1, 1]) drawHorn(figure, [x + side * 6, y - 5], side);
		return;
	}
	figure.draw(ball(x + (isSide ? 1 : 0), y, 8.8, 8, "s"));
	drawFace(figure, [x, y], moment);
	let fringe: Point[] = isSide
		? [
				[x + 9.4, y - 0.6],
				[x + 8, y - 6],
				[x + 2, y - 9.4],
				[x - 6, y - 8],
				[x - 10, y - 1],
				[x - 8, y + 8],
				[x - 2, y + 7],
				[x - 1, y - 0.6],
				[x + 5, y - 3],
			]
		: [
				[x - 9.6, y + 6],
				[x - 10, y - 2],
				[x - 6, y - 8],
				[x, y - 9.8],
				[x + 6, y - 8],
				[x + 10, y - 2],
				[x + 9.6, y + 6],
				[x + 7, y + 1],
				[x + 5, y - 2.4],
				[x - 1, y - 0.8],
				[x - 6, y - 1.6],
				[x - 7.4, y + 2],
			];
	figure.draw(flat(fringe, "m"));
	figure.mark(
		limb(
			[
				[x - 5, y - 5],
				[x + 1, y - 6.8],
			],
			1.3,
			1,
			"n",
		),
	);
	for (let side of isSide ? [-1] : [-1, 1])
		drawHorn(figure, [x + side * (isSide ? 1 : 6), y - 6], side);
}

/** Draws her in a moment: wings wide and a hand out as she reaches, and drawn back with what she took. */
function drawSuccubus(moment: Moment): Figure {
	let { frame, isHurt, isTired, sink, step, thrust, view } = moment;
	let figure = new Figure(FRAME.width, FRAME.height);
	let isSide = view === "side";
	let isUp = view === "up";
	let [x, y] = [FEET[0] + (isSide ? choose(-thrust, [isHurt, -2]) : 0), 31 + sink];
	let open = choose(
		0.2 + frame * 0.1,
		[isHurt, 0.6],
		[isTired, -0.3],
		[thrust < 0, -thrust],
		[thrust > 0, 0],
	);
	let way = isSide ? -1 : 1;
	let drawBack = (): void => {
		for (let side of isSide ? [-1] : [-1, 1]) drawWing(figure, [x + side * 3, y - 1], side, open);
		drawTail(figure, [
			[x + way * 2, y + 7],
			[x + way * 9, y + 16],
			[x + way * 18, y + 16],
			[x + way * (19 + step), y + 9],
		]);
	};
	let head: Point = [x + (isSide ? 1 : 0), y - 12 + (isTired ? 2 : 0)];
	if (!isUp) {
		drawBack();
		figure.head([head[0], y - 5], () => drawHair(figure, head, moment));
	}
	drawLegs(figure, [x, y], moment);
	drawTorso(figure, [x, y], isSide);
	if (isUp && thrust === 0) drawArms(figure, [x, y], moment);
	drawCape(figure, [x, y], moment);
	if (isUp) drawBack();
	if (isUp && thrust !== 0) drawArms(figure, [x, y], moment);
	figure.head([head[0], y - 5], () => drawHead(figure, head, moment));
	if (!isUp) drawArms(figure, [x, y], moment);
	return figure;
}

/** The Succubus. */
export const SUCCUBUS: StyleCreature = {
	head: 46,
	drawing: {
		...FRAME,
		feet: FEET,
		shadow: 1,
		lift: 4,
		rest: "side",
		draw: drawSuccubus,
		palettes: coatsOf({
			a: "#6c70a8",
			b: "#40447c",
			c: "#282848",
			d: "#a868d8",
			e: "#683c9c",
			f: "#402468",
			s: "#ffdcd8",
			n: "#ff90d0",
			m: "#d83890",
			i: "#fff0c8",
			I: "#c89868",
			k: "#8c4840",
			K: "#542c34",
			l: "#48b8a8",
			L: "#b0fff0",
			x: "#30a890",
		}),
	},
};
