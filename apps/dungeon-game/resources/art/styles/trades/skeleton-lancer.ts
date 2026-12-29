/**
 * The skeleton with a spear: the bones of the caves under the band of a dented cap, both hands on a shaft taller than
 * it is. It draws the spear back level and then runs it out as far as its arms go.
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
	Figure,
	flat,
	limb,
	pixels,
	reach,
	rod,
	shaped,
} from "../../creatures/figure";
import { drawSkull } from "../../creatures/human";

/** The room somebody with a spear needs around them, and the place of their feet in it. */
export const LANCER_FRAME = { width: 88, height: 60 } as const;
export const LANCER_FEET: Point = [44, 44];

/**
 * How a spear is held: the first hand from the middle of the shoulders, its angle, how much shaft is behind and before
 * that hand, and how far along it the second one goes, if it does.
 */
export interface Hold {
	at: Point;
	angle: number;
	back: number;
	front: number;
	second: number | null;
}

/** How thick a spear is, and how large its blade. */
export interface SpearSize {
	shaft: number;
	blade: number;
}

/** The holds of each view: at rest, drawn back, halfway out and thrust. A spear seen from its end looks shorter. */
const HOLDS: Readonly<Record<Moment["view"], readonly [Hold, Hold, Hold, Hold]>> = {
	down: [
		{ at: [-9, 4], angle: 0, back: 6, front: 20, second: null },
		{ at: [-11, -3], angle: 176, back: 13, front: 6, second: 7 },
		{ at: [-4, 2], angle: 178, back: 5, front: 11, second: 6 },
		{ at: [-1.4, 4], angle: 180, back: 3, front: 13, second: 5 },
	],
	side: [
		{ at: [11, 3.4], angle: 0, back: 6, front: 20, second: null },
		{ at: [-5.6, 5.6], angle: 90, back: 12, front: 14, second: 11 },
		{ at: [-1, 5], angle: 90, back: 9, front: 18, second: 9 },
		{ at: [3, 4], angle: 90, back: 5, front: 23, second: 6 },
	],
	up: [
		{ at: [9, 4], angle: 0, back: 6, front: 20, second: null },
		{ at: [10, 5], angle: -3, back: 10, front: 8, second: 6 },
		{ at: [5, -4], angle: -2, back: 8, front: 12, second: 5 },
		{ at: [2, -7], angle: 0, back: 7, front: 16, second: 5 },
	],
};

/** Joins two numbers by a share from 0 to 1. */
function mix(from: number, to: number, share: number): number {
	return from + (to - from) * share;
}

/**
 * How a spear is held in a moment, the same for whoever carries one: upright at rest, drawn back level, thrust ahead,
 * leaned on when out of breath, and loose as a blow lands.
 */
export function holdOf({ isHurt, isTired, thrust, view }: Moment): Hold {
	let [rest, drawn, half, struck] = HOLDS[view];
	let way = view === "down" ? -1 : 1;
	if (isHurt) return { ...rest, at: [rest.at[0] + way * 2, rest.at[1] - 2], angle: way * 22 };
	if (isTired)
		return {
			...rest,
			at: [way * (view === "side" ? 11 : 10), 1],
			angle: way * -4,
			back: 11,
			front: 15,
			second: 4,
		};
	if (thrust > 0) return thrust < 1 ? half : struck;
	if (thrust === 0) return rest;
	return {
		...drawn,
		at: [mix(half.at[0], drawn.at[0], -thrust), mix(half.at[1], drawn.at[1], -thrust)],
	};
}

/**
 * The elbow of an arm whose two bones are as long as each other, seen from the side: behind an arm drawn back and under one
 * that reaches ahead.
 */
export function elbowOf(from: Point, hand: Point, bone: number): Point {
	let [across, down] = [hand[0] - from[0], hand[1] - from[1]];
	let far = Math.max(1, Math.hypot(across, down));
	let out = Math.min(bone * 0.7, Math.sqrt(Math.max(0, bone ** 2 - (far / 2) ** 2))) / far;
	return [from[0] + across / 2 - down * out, from[1] + down / 2 + across * out];
}

/** Draws the spear of every lancer from its first hand: a straight shaft, a leaf blade and a red ribbon tied under it. */
export function drawSpear(
	figure: Figure,
	hand: Point,
	{ angle, back, front }: Hold,
	{ blade, shaft }: SpearSize,
	{ frame, step }: Moment,
): void {
	let neck = reach(hand, angle, front);
	let at = (along: number, across: number): Point =>
		reach(reach(neck, angle, along * blade), angle + 90, across * blade);
	let isUpright = Math.abs(Math.cos((angle * Math.PI) / 180)) > 0.7;
	let sway = step * 0.8 + (frame % 2) * 0.6;
	let knot = at(-1, 0);
	let tail = (far: number, away: number): Point =>
		isUpright
			? [knot[0] + (far + sway) * blade, knot[1] + away * blade]
			: [knot[0] - (away - sway) * blade, knot[1] + far * blade];
	figure.draw(rod(hand, angle, -back, front, shaft, "kK"));
	figure.draw(
		shaped([knot, tail(3.4, 1.6), tail(4.4, 5)], [1, 1.1, 0.7], "r"),
		shaped([knot, tail(1.6, 3), tail(1.8, 6)], [1, 1, 0.6], "R"),
	);
	figure.draw(
		flat([at(0, -1), at(2.4, -2.6), at(5, -2), at(8.6, 0), at(5, 2), at(2.4, 2.6), at(0, 1)], "l"),
		flat([at(0, 0), at(8.6, 0), at(5, 2), at(2.4, 2.6), at(0, 1)], "m"),
	);
	figure.draw(limb([at(-1, -1.3), at(-1, 1.3)], 0.9, 0.9, "r"));
}

/** An arm of two bones, with a knob at each joint and a fist of bone. */
function drawArm(figure: Figure, from: Point, hand: Point, bend: Point): void {
	let elbow: Point = [(from[0] + hand[0]) / 2 + bend[0], (from[1] + hand[1]) / 2 + bend[1]];
	let half = ([x, y]: Point, [toX, toY]: Point): Point => [(x + toX) / 2, (y + toY) / 2];
	figure.draw(
		shaped(
			[from, half(from, elbow), elbow, half(elbow, hand), hand],
			[1.3, 0.6, 1.1, 0.6, 1],
			"ac",
		),
		ball(hand[0], hand[1], 1.7, 1.6, "ac"),
	);
}

/** Its shins, thin between the knobs of the knee and the ankle, over long flat feet. */
function drawLegs(figure: Figure, [x, y]: Point, { isHurt, step, thrust, view }: Moment): void {
	let isSide = view === "side";
	for (let side of [-1, 1]) {
		let stride = step * side;
		let braced = thrust === 0 && !isHurt ? 0 : 1;
		let wide = isSide ? 1.4 + braced * 3 : 2.7 + braced;
		let foot: Point = [
			LANCER_FEET[0] + side * wide + (isSide ? stride * 2.6 : 0),
			LANCER_FEET[1] - 1 - Math.max(0, stride) * 1.6,
		];
		let hip: Point = [x + side * (isSide ? 0.8 : 2.2), y + 4.6];
		let knee: Point = [(hip[0] + foot[0]) / 2 + (isSide ? 1 : side * 0.4), (hip[1] + foot[1]) / 2];
		figure.draw(shaped([hip, knee, foot], [1.4, 1, 1.2], "ac"));
		figure.draw(
			ball(foot[0] + (isSide ? 1 : side * 0.6), foot[1] + 0.3, isSide ? 2.6 : 2, 1.1, "ac"),
		);
	}
}

/** Its chest: bright ribs over the dark between them, the spine, and the hips. */
function drawRibs(figure: Figure, [x, y]: Point, view: Moment["view"]): void {
	let isSide = view === "side";
	let half = isSide ? 3.4 : 4.6;
	let rib = (down: number, wide: number): void => {
		figure.mark(
			limb(
				[
					[x - wide, y + down + 0.5],
					[x, y + down],
					[x + wide, y + down + 0.5],
				],
				0.65,
				0.65,
				"a",
			),
		);
	};
	figure.draw(ball(x, y + 4.6, half - 1, 1.5, "ac"));
	figure.draw(ball(x, y, half, 4, "o"));
	for (let [index, down] of [-2.7, -0.6, 1.5].entries()) rib(down, half - 0.8 - index * 0.5);
	let spine = isSide ? x - 2 : x;
	figure.mark(
		limb(
			[
				[spine, y - 3.4],
				[spine, y + 4],
			],
			0.7,
			0.7,
			view === "up" ? "a" : "c",
		),
	);
}

/** The band of a cap that lost its bowl: iron around the brow and one strip over the bone, with a dent. */
function drawBand(figure: Figure, [x, y]: Point, { view }: Moment): void {
	let isSide = view === "side";
	let [left, right] = isSide ? [-6, 5.6] : [-5.8, 5.8];
	let low = view === "up" ? 0 : -2.4;
	let strip: ReadonlyArray<Point> = isSide
		? [
				[x - 5.8, y - 2.6],
				[x - 1, y - 6.8],
				[x + 5, y - 3.4],
			]
		: [
				[x, y - 6.6],
				[x, y + low - 1],
			];
	figure.draw(limb(strip, 1, 1, "lm"));
	figure.draw(
		limb(
			[
				[x + left, y + low - 1],
				[x + (isSide ? 1 : 2.4), y + low - 1],
				[x + (isSide ? 2.6 : 4), y + low - 0.2],
				[x + right, y + low - 1.2],
			],
			1.2,
			1.2,
			"lmM",
		),
	);
	figure.mark(
		pixels(["M"], Math.round(x + (isSide ? 2 : 3)), Math.round(y + low - 2)),
		pixels(["w"], Math.round(x - 4), Math.round(y + low - 2)),
	);
}

/** Its skull, whose jaw falls and whose eyes sink as it runs out of breath. */
function drawHead(figure: Figure, at: Point, moment: Moment): void {
	let { isTired, thrust, view } = moment;
	let front = view === "side" ? 2 : 0;
	if (view !== "up" && (isTired || thrust > 0))
		figure.draw(ball(at[0] + front, at[1] + 5.6, 3.6, 2.4, "sS"));
	drawSkull(figure, at, moment);
	if (isTired && view === "down")
		figure.mark(
			pixels(["ooo"], Math.round(at[0] - 5), Math.round(at[1])),
			pixels(["ooo"], Math.round(at[0] + 1), Math.round(at[1])),
		);
	drawBand(figure, at, moment);
}

/** Draws its pieces in the order that they cover each other from where it is seen. */
function drawLancer(moment: Moment): Figure {
	let { isHurt, isTired, sink, thrust, view } = moment;
	let figure = new Figure(LANCER_FRAME.width, LANCER_FRAME.height);
	let isSide = view === "side";
	let turn = view === "up" ? 1 : -1;
	let push = isSide ? choose(thrust * 2, [isHurt, -2]) : 0;
	let middle: Point = [LANCER_FEET[0] + push, LANCER_FEET[1] - 8 + sink];
	let shoulder = middle[1] - 2.6;
	let from = (side: number): Point => [middle[0] + (isSide ? 0 : side * 4.8), shoulder];
	let hold = holdOf(moment);
	let hand: Point = [middle[0] + hold.at[0], shoulder + hold.at[1]];
	let second: Point =
		hold.second === null
			? [middle[0] + (isSide ? -3 - moment.step * 2 : -turn * 6.6), shoulder + 7]
			: reach(hand, hold.angle, hold.second);
	let isLevel = isSide && thrust !== 0 && !isHurt;
	let bend = (side: number, to: Point): Point => {
		if (!isLevel) return isSide ? [-1.4, 1.6] : [side * (hold.second === null ? 0.6 : 1.6), 1];
		let elbow = elbowOf(from(side), to, 5.2);
		return [elbow[0] - (middle[0] + to[0]) / 2, elbow[1] - (shoulder + to[1]) / 2];
	};
	let other = (): void => drawArm(figure, from(-turn), second, bend(-turn, second));
	let strike = (): void => {
		drawSpear(figure, hand, hold, { shaft: 0.9, blade: 1 }, moment);
		if (isLevel) other();
		if (hold.second !== null && view === "down") other();
		drawArm(figure, from(turn), hand, bend(turn, hand));
	};
	let isBehind = view === "up" && thrust > 0;
	let isLow = view === "down" && hold.second !== null;
	if (isBehind) strike();
	if ((isSide && !isLevel) || (view === "up" && hold.second !== null)) other();
	drawLegs(figure, middle, moment);
	drawRibs(figure, middle, view);
	if (!isSide && hold.second === null) other();
	if (isLow) strike();
	let head: Point = [
		middle[0] + (isSide ? 1 : 0),
		middle[1] - 10 + (isTired ? 1.4 : 0) + (thrust > 0 && !isBehind ? 1 : 0),
	];
	figure.head([middle[0], shoulder], () => drawHead(figure, head, moment));
	if (!isBehind && !isLow) strike();
	if (isSide && isTired) figure.draw(ball(second[0], second[1], 1.8, 1.7, "ac"));
	return figure;
}

/** The skeleton with a spear. */
export const SKELETON_LANCER: StyleCreature = {
	head: 25,
	drawing: {
		...LANCER_FRAME,
		feet: LANCER_FEET,
		shadow: 1,
		rest: "side",
		draw: drawLancer,
		palettes: coatsOf(
			{
				a: "#ece3cd",
				c: "#b3a48f",
				s: "#ece3cd",
				S: "#b3a48f",
				k: "#b07c4c",
				K: "#6c4830",
				l: "#dce0ec",
				m: "#8c94a8",
				M: "#505468",
				r: "#e04848",
				R: "#982c40",
			},
			{
				strong: { a: "#7f8fb0", c: "#4f5a80", s: "#7f8fb0", S: "#4f5a80" },
				rare: { a: "#b7f5e0", c: "#5cb8bd", s: "#b7f5e0", S: "#5cb8bd" },
				"rare-strong": { a: "#e6b8ff", c: "#9a6bd0", s: "#e6b8ff", S: "#9a6bd0" },
			},
		),
	},
};
