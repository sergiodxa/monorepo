/**
 * The goblin with a spear: one of the goblins under a knotted scarf, with a spear half as long again as it is tall. It
 * draws it back level and runs it out with both hands.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Moment } from "../../creatures/creature";
import type { Point } from "../../creatures/figure";
import type { StyleCreature } from "../look";

import { coatsOf } from "../../creatures/creature";
import { ball, choose, Figure, flat, limb, pixels, reach, shaped } from "../../creatures/figure";
import { flip } from "../../sprite";

import { drawSpear, elbowOf, holdOf, LANCER_FEET, LANCER_FRAME } from "./skeleton-lancer";

/** The colors every goblin shares: its skin, its eyes, its leather and its brass. */
export const GOBLIN_COLORS = {
	a: "#b0dc58",
	b: "#68a038",
	c: "#386428",
	s: "#a85838",
	k: "#c08850",
	K: "#704424",
	y: "#f8d050",
	x: "#ffe860",
} as const;

/** A long ear, up as it threatens and down as it is hurt, tired or afraid. */
function drawEar(figure: Figure, [x, y]: Point, side: number, droop: number, isUp: boolean): void {
	figure.draw(
		flat(
			[
				[x + side * 5, y - 3],
				[x + side * 14, y - 4 + droop],
				[x + side * 6, y + 3],
			],
			"b",
		),
	);
	if (isUp) return;
	figure.mark(
		limb(
			[
				[x + side * 7, y - 0.5],
				[x + side * 11, y - 2.5 + droop * 0.8],
			],
			0.6,
			0.6,
			"s",
		),
	);
}

/** The eyes of a goblin: narrow and yellow, crossed as it is hurt, half shut as it rests, and round in a fright. */
function eyeOf({ isHurt, isTired }: Moment, isAfraid: boolean): string[] {
	return choose(
		["oo.", "xoo", "xx."],
		[isHurt, ["o.o", ".o.", "o.o"]],
		[isTired, ["ccc", "ooo"]],
		[isAfraid, ["www", "wow", "www"]],
	);
}

/** Its face from the side, with the near ear laid back. */
function drawProfile(
	figure: Figure,
	[x, y]: Point,
	moment: Moment,
	droop: number,
	isAfraid: boolean,
): void {
	figure.draw(ball(x, y, 6.6, 6, "abc"), ball(x + 7, y + 1.5, 2.6, 1.5, "ab"));
	figure.draw(
		flat(
			[
				[x - 1, y - 2],
				[x - 11, y - 6 + droop],
				[x - 2, y + 3],
			],
			"a",
		),
	);
	let mouth = isAfraid ? [".oo", ".ow"] : ["oooo", "w..."];
	figure.mark(
		pixels(flip(eyeOf(moment, isAfraid)), Math.round(x + 1), Math.round(y - 2)),
		pixels(mouth, Math.round(x + 2), Math.round(y + 3)),
	);
}

/** Draws the head of a goblin around its middle, for what it wears to go over. */
export function drawGoblinHead(
	figure: Figure,
	[x, y]: Point,
	moment: Moment,
	isAfraid = false,
): void {
	let { isHurt, isTired, thrust, view } = moment;
	let droop = choose(0, [isHurt || isAfraid, 5], [isTired, 3], [thrust < 0, -2]);
	if (view === "side") {
		drawProfile(figure, [x, y], moment, droop, isAfraid);
		return;
	}
	for (let side of [-1, 1]) drawEar(figure, [x, y], side, droop, view === "up");
	figure.draw(ball(x, y, 7.4, 6.2, "abc"));
	if (view === "up") return;
	let eye = eyeOf(moment, isAfraid);
	let top = Math.round(y - 2);
	let mouth = isAfraid ? ["..oooo..", ".owowow."] : ["oooooooo", ".wo..ow."];
	figure.mark(
		pixels(eye, Math.round(x - 5), top),
		pixels(flip(eye), Math.round(x + 2), top),
		pixels(mouth, Math.round(x - 4), Math.round(y + 3)),
	);
	figure.draw(ball(x, y + 1.5, 1.3, 1.9, "ab"));
}

/** An arm that swells over and under a thin elbow, and ends in a big hand with a thumb. */
export function drawGoblinArm(figure: Figure, from: Point, hand: Point, bend: Point): void {
	let elbow: Point = [(from[0] + hand[0]) / 2 + bend[0], (from[1] + hand[1]) / 2 + bend[1]];
	let fore: Point = [(elbow[0] + hand[0]) / 2, (elbow[1] + hand[1]) / 2];
	figure.draw(
		shaped([from, elbow, fore, hand], [1.9, 1.1, 1.7, 1.1], "abc"),
		ball(hand[0], hand[1], 2.1, 1.9, "ab"),
	);
}

/** Its short legs, thick at the thigh, in boots with a turned toe. */
export function drawGoblinLegs(
	figure: Figure,
	[x, y]: Point,
	[feetX, feetY]: Point,
	{ isHurt, step, thrust, view }: Moment,
): void {
	let isSide = view === "side";
	for (let side of [-1, 1]) {
		let stride = step * side;
		let spread = thrust === 0 && !isHurt ? 0 : 1;
		let across = isSide ? side * (1.2 + spread * 1.6) + stride * 2.4 : side * (2.7 + spread * 0.8);
		let foot: Point = [feetX + across, feetY - Math.max(0, stride) * 1.5];
		let hip: Point = [x + side * (isSide ? 0.6 : 2.5), y + 3];
		figure.draw(shaped([hip, [foot[0], foot[1] - 2.4]], [2.2, 1.3], "bc"));
		let toe = isSide ? 1 : side * 0.5;
		figure.draw(
			shaped(
				[
					[foot[0], foot[1] - 2.6],
					[foot[0] + toe, foot[1] - 1.2],
				],
				[1.5, 1.7],
				"kK",
			),
			ball(foot[0] + toe, foot[1] - 0.9, 2.5, 1.3, "kK"),
		);
	}
}

/** Its tunic, torn at the hem, with a belt and a buckle. */
export function drawGoblinTunic(figure: Figure, [x, y]: Point, { view }: Moment): void {
	let wide = view === "side" ? 4.3 : 5;
	figure.draw(
		ball(x, y, wide, 4.4, "def"),
		flat(
			[
				[x - wide + 0.4, y + 1],
				[x + wide - 0.4, y + 1],
				[x + wide + 0.6, y + 4.6],
				[x + 1.6, y + 3.8],
				[x - 0.6, y + 5],
				[x - 2.6, y + 3.8],
				[x - wide - 0.6, y + 4.6],
			],
			"e",
		),
	);
	figure.mark(
		limb(
			[
				[x - wide + 0.6, y + 1.6],
				[x + wide - 0.6, y + 1.6],
			],
			0.7,
			0.7,
			"K",
		),
	);
	if (view !== "up")
		figure.mark(pixels(["yy"], x - (view === "side" ? -1 : 1), Math.floor(y + 1.2)));
}

/** The scarf around its brow, with a knot and two tails that fly as it runs. */
function drawScarf(figure: Figure, [x, y]: Point, { frame, step, thrust, view }: Moment): void {
	let isSide = view === "side";
	let sway = step + (frame % 2) * 0.6 - Math.max(0, thrust);
	if (view !== "down") {
		let knot: Point = isSide ? [x - 5.6, y - 3.4] : [x, y - 1];
		let away = isSide ? -1 : 0.4;
		figure.draw(
			shaped(
				[knot, [knot[0] + away * 3 - 1, knot[1] + 2], [knot[0] + away * 5 - 1, knot[1] + 5 + sway]],
				[1, 1.4, 0.8],
				"e",
			),
			shaped(
				[
					knot,
					[knot[0] + away * 2 + 1.4, knot[1] + 3],
					[knot[0] + away * 2 + 2, knot[1] + 6 - sway],
				],
				[1, 1.3, 0.8],
				"f",
			),
		);
		figure.draw(ball(knot[0], knot[1], 1.5, 1.4, "de"));
	}
	let low = view === "up" ? -1.6 : -3.6;
	figure.draw(
		limb(
			[
				[x - 6, y + low],
				[x, y + low - 0.6],
				[x + 6, y + low],
			],
			1.3,
			1.3,
			"def",
		),
		ball(x, y - 4.4, 5.8, 2.6, "def"),
	);
	if (view === "up") figure.draw(ball(x, y - 1.6, 1.5, 1.4, "de"));
}

/** Draws its pieces in the order that they cover each other from where it is seen. */
function drawLancer(moment: Moment): Figure {
	let { isHurt, isTired, sink, step, thrust, view } = moment;
	let figure = new Figure(LANCER_FRAME.width, LANCER_FRAME.height);
	let isSide = view === "side";
	let turn = view === "up" ? 1 : -1;
	let push = isSide ? choose(thrust * 2, [isHurt, -2]) : 0;
	let middle: Point = [LANCER_FEET[0] + push, LANCER_FEET[1] - 8.4 + sink];
	let shoulder = middle[1] - 2.4;
	let from = (side: number): Point => [middle[0] + (isSide ? 0 : side * 4.4), shoulder];
	let hold = holdOf(moment);
	let hand: Point = [middle[0] + hold.at[0], shoulder + hold.at[1]];
	let second: Point =
		hold.second === null
			? [middle[0] + (isSide ? -3 - step * 2 : -turn * 6.6), shoulder + 6]
			: reach(hand, hold.angle, hold.second);
	let isLevel = isSide && thrust !== 0 && !isHurt;
	let bend = (side: number, to: Point): Point => {
		if (!isLevel) return isSide ? [-1.2, 1.4] : [side, 0.8];
		let elbow = elbowOf(from(side), to, 5.2);
		return [elbow[0] - (middle[0] + to[0]) / 2, elbow[1] - (shoulder + to[1]) / 2];
	};
	let other = (): void => drawGoblinArm(figure, from(-turn), second, bend(-turn, second));
	let strike = (): void => {
		drawSpear(figure, hand, hold, { shaft: 0.9, blade: 1 }, moment);
		if (isLevel) other();
		if (hold.second !== null && view === "down") other();
		drawGoblinArm(figure, from(turn), hand, bend(turn, hand));
	};
	let isBehind = view === "up" && thrust > 0;
	let isLow = view === "down" && hold.second !== null;
	if (isBehind) strike();
	if ((isSide && !isLevel) || (view === "up" && hold.second !== null)) other();
	drawGoblinLegs(figure, middle, LANCER_FEET, moment);
	drawGoblinTunic(figure, middle, moment);
	if (!isSide && hold.second === null) other();
	if (isLow) strike();
	let head: Point = [
		middle[0] + (isSide ? 1 : 0),
		shoulder - 5.6 + (isTired ? 1.2 : 0) + (thrust > 0 && !isBehind ? 1 : 0),
	];
	figure.head([middle[0], shoulder], () => {
		drawGoblinHead(figure, head, moment);
		drawScarf(figure, head, moment);
	});
	if (!isBehind && !isLow) strike();
	if (isSide && isTired) figure.draw(ball(second[0], second[1], 2, 1.8, "ab"));
	return figure;
}

/** The goblin with a spear. */
export const GOBLIN_LANCER: StyleCreature = {
	head: 24,
	drawing: {
		...LANCER_FRAME,
		feet: LANCER_FEET,
		shadow: 0.9,
		rest: "side",
		draw: drawLancer,
		palettes: coatsOf({
			...GOBLIN_COLORS,
			d: "#70c8d8",
			e: "#30809c",
			f: "#204868",
			l: "#dce0ec",
			m: "#8c94a8",
			r: "#e04848",
			R: "#982c40",
		}),
	},
};
