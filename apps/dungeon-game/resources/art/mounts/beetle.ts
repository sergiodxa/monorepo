/**
 * The glowing beetle: a shell like a lacquered bowl, over a belly that lights the floor.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Figure, Point, Shape } from "../creatures/figure";
import type { Grid } from "../sprite";

import { ball, curve, limb, shaped } from "../creatures/figure";

import type { Moment, MountLook } from "./mount";

import { cloth, FRAME, mark } from "./mount";

/** The face from the front. */
const FACE: Grid = [
	".oo..........oo.",
	"oggo........oggo",
	"ogGho......ohGgo",
	".ooohoooooohooo.",
	"....ohabbbbho...",
	"...oaaabbbbbbo..",
	"..oaaabbbbbbbco.",
	"..odddddddddddo.",
	".ohhhhhhhhhhhHo.",
	".ohvvhhhhhhvvHo.",
	".ohvxhhhhhhxvHo.",
	".ohvxhhhhhhxvHo.",
	".ohhhhhhhhhhhHo.",
	"..ohhghhhhghHo..",
	"...ohhggggHHo...",
	"....oooooooo....",
];

/** Which of its legs is ahead at a moment: they step by turns, three at a time. */
function stepOf({ isMoving, turn }: Moment): number {
	return isMoving ? [1, 0, -1, 0][turn % 4]! : 0;
}

/** A feeler from its root, with a small lamp at its end. */
function feeler(figure: Figure, root: Point, bend: Point, tip: Point): void {
	figure.draw(
		limb(curve([root, bend, tip]), 0.6, 0.5, "h"),
		ball(tip[0], tip[1] + 0.4, 1.5, 1.5, "gG"),
	);
}

/** How far its shell bulges at its corners. */
const BULGE = 2.3;

/** Half of an oval that sits on its flat side: a wing case lit from the upper left. */
function dome([x, y]: Point, wide: number, high: number): Shape {
	return (column, row) => {
		let [across, down] = [(column - x) / wide, (row - y) / high];
		if (row > y || Math.abs(across) ** BULGE + down * down > 1) return null;
		if (row > y - 1.2) return "d";
		let light = across * 0.55 + down * 0.85;
		if (light < -0.7) return "a";
		return light < -0.1 ? "b" : "c";
	};
}

/** A leg from the side, bent at its knee. */
function sideLeg(figure: Figure, [x, y]: Point, stride: number, isNear: boolean): void {
	let foot = x + stride * 2.6;
	let ground = FRAME.y - 0.8 - (stride * (isNear ? 1 : -1) > 0.6 ? 1 : 0);
	figure.draw(
		shaped(
			[
				[x, y + 1.6],
				[foot - 2.2, y + 3],
				[foot, ground],
			],
			isNear ? [1.4, 1.1, 0.9] : [1.1, 0.9, 0.8],
			isNear ? "kK" : "KK",
		),
	);
}

/** The legs seen from the front or from behind, two on each side, which step by turns. */
function sideLegs(figure: Figure, { isMoving, turn }: Moment, y: number): void {
	for (let side of [-1, 1]) {
		for (let pair of [0, 1]) {
			let isUp = isMoving && side * (pair === 1 ? 1 : -1) > 0 === turn % 4 < 2;
			let at = (across: number, down: number): Point => [FRAME.x + side * across, down];
			let foot = at(10.4 - pair * 2, FRAME.y - 2.6 + pair * 2 - (isUp ? 1.2 : 0));
			figure.draw(
				shaped([at(6, y + 2), at(9.6 - pair, y + 2 + pair * 1.6), foot], [1.6, 1.4, 1], "kK"),
			);
		}
	}
}

/** The animal from its right side, with its head to the right. */
function drawSide(moment: Moment, figure: Figure, y: number): void {
	let { reach } = moment;
	let step = stepOf(moment);
	for (let [index, x] of [18, 25, 32].entries())
		sideLeg(figure, [x, y], index === 1 ? step : -step, false);
	figure.draw(ball(14.6, y + 1.2, 6.4, 3.4, "gGl"), ball(23, y + 2, 9, 2, "GGl"));
	for (let [index, x] of [16.6, 24, 31].entries())
		sideLeg(figure, [x, y], index === 1 ? -step : step, true);
	let [x, top] = [36 + reach * 0.4, y + 0.6];
	feeler(figure, [x + 2.4, top - 3], [x + 6, top - 5], [x + 9, top - 2.4 + step * 0.6]);
	figure.draw(ball(x, top, 5, 4.4, "hhH"));
	feeler(figure, [x + 0.6, top - 3], [x + 3.6, top - 7.4], [x + 8.4, top - 7.6 - step * 0.6]);
	figure.mark(
		mark(["vv", "vx", "vx"], x + 1.4, top - 2),
		mark(["gg"], x - 1.6, top + 2),
		mark(["xx"], x + 3, top + 2.4),
	);
	figure.draw(dome([22.6, y + 1.8], 12, 9));
	figure.mark(
		mark(["d", "d", "d", "d", "d"], 31, y - 3),
		ball(14.6, y - 1.4, 1.1, 0.9, "G"),
		ball(18.4, y + 0.4, 1.1, 0.9, "G"),
		ball(28.6, y - 0.4, 1.1, 0.9, "G"),
	);
	if (moment.isWild !== true) cloth(figure, [23.4, y - 5.8], 6, 5.2);
}

/** Both feelers, from the front or from behind, by where they grow. */
function feelers(figure: Figure, [across, y]: Point, high: number, step: number): void {
	for (let side of [-1, 1]) {
		let end = y - high - 0.6 + side * step;
		feeler(
			figure,
			[FRAME.x + side * across, y],
			[FRAME.x + side * 6, y - high],
			[FRAME.x + side * 11, end],
		);
	}
}

/** The animal from the front, whose head hides the lap of its rider. */
function drawFront(moment: Moment, behind: Figure, front: Figure, y: number): void {
	sideLegs(behind, moment, y);
	behind.draw(ball(FRAME.x, y + 3, 8.6, 3, "gGl"), dome([FRAME.x, y + 3], 10, 10));
	let head = y + 2.4;
	front.draw(dome([FRAME.x, y + 1.6], 8, 5));
	feelers(front, [2.4, head - 3], 3, stepOf(moment));
	front.draw(ball(FRAME.x, head, 6, 4.4, "hhH"));
	front.mark(
		mark(["vv....vv", "vx....xv", "vx....xv"], FRAME.x - 4, head - 2),
		mark(["g..g", ".gg."], FRAME.x - 2, head + 1.8),
	);
}

/** The animal from behind, with its rider over it. */
function drawBack(moment: Moment, behind: Figure, y: number): void {
	feelers(behind, [2, y - 8], 3, stepOf(moment));
	sideLegs(behind, moment, y);
	behind.draw(ball(FRAME.x, y + 3.2, 7.6, 3.6, "gGl"), dome([FRAME.x, y + 2.4], 9.6, 10));
	behind.mark(
		limb(
			[
				[FRAME.x, y - 6],
				[FRAME.x, y + 2],
			],
			0.6,
			0.6,
			"d",
		),
		ball(FRAME.x - 5, y, 1.2, 1.1, "G"),
		ball(FRAME.x + 5, y, 1.2, 1.1, "G"),
	);
}

/** The glowing beetle, a lantern with legs. */
export const BEETLE: MountLook = {
	back: 11,
	face: FACE,
	palette: {
		o: "#101428",
		a: "#70b8e8",
		b: "#3868b0",
		c: "#28447c",
		d: "#1c2c58",
		g: "#f8ffb0",
		G: "#c8f060",
		l: "#78c850",
		h: "#4c4478",
		H: "#342c58",
		x: "#100c1c",
		v: "#ffffff",
		k: "#5c5488",
		K: "#3c345c",
	},
	draw(view, moment, behind, front) {
		let y = 24 - moment.rise * 0.6;
		if (view === "side") drawSide(moment, behind, y);
		else if (view === "down") drawFront(moment, behind, front, y);
		else drawBack(moment, behind, y);
	},
};
