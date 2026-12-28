/**
 * The Greater Demon: the lord of the rivers, all horns, wings and shoulders over a pair of goat legs, with a belt of
 * fire. It opens its wings and lifts both claws before it calls anybody.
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
const FRAME = { width: 78, height: 66 } as const;
const FEET: Point = [39, 60];

/** A wing: one sail of skin with two points at its edge, under a thick bone. */
function drawWing(figure: Figure, [x, y]: Point, side: number, open: number): void {
	let wrist: Point = [x + side * (11 + open * 7), y - 13 - open * 6];
	let tip: Point = [x + side * (19 + open * 12), y - 5 - open * 5];
	let low = y + 15 - open * 3;
	figure.draw(
		flat(
			[
				[x, y - 3],
				wrist,
				tip,
				[x + side * (17 + open * 10), low - 4],
				[x + side * (12 + open * 6), low - 6],
				[x + side * (9 + open * 4), low + 2],
				[x, y + 7],
			],
			"e",
		),
	);
	figure.draw(limb([[x, y], wrist, tip], 2.6, 1.6, "d"));
}

/** How far its wings are open in a moment. */
function openOf({ frame, isHurt, isTired, pose, thrust }: Moment): number {
	let rest = pose === "idle" ? frame * 0.12 : 0.1;
	return choose(rest, [isTired, -0.3], [isHurt, 0.4], [thrust < 0, -thrust], [thrust > 0, 0.4]);
}

/** The place at a share of the way between two others. */
function between([x, y]: Point, [toX, toY]: Point, share: number): Point {
	return [x + (toX - x) * share, y + (toY - y) * share];
}

/** A goat's leg: a shaggy thigh, the hock bent backwards, a tuft over the ankle and a split hoof. */
function drawLeg(figure: Figure, hip: Point, [x, y]: Point, way: number): void {
	let isSide = way === 0;
	let knee: Point = isSide ? [hip[0] + 4, hip[1] + 5] : [hip[0] + way * 3.4, hip[1] + 4.6];
	let hock: Point = isSide ? [x - 3.6, y - 7] : [x - way * 1, y - 7];
	figure.draw(shaped([hip, knee, hock, [x, y - 4]], [6.2, 5, 2.6, 2.4], "mM"));
	let half = isSide ? 4 : 5;
	figure.draw(
		flat(
			[
				[x - 2.6, y - 5],
				[x + 2.6, y - 5],
				[x + half + (isSide ? 2 : 0), y],
				[x - half, y],
			],
			"k",
		),
		flat(
			[
				[x - 4.4, y - 7.4],
				[x + 3.4, y - 7.4],
				[x + 4.6, y - 2.6],
				[x + 1.6, y - 4],
				[x, y - 2.4],
				[x - 1.8, y - 4],
				[x - 5, y - 2.6],
			],
			"m",
		),
	);
	if (!isSide)
		figure.mark(
			flat(
				[
					[x - 0.5, y - 3],
					[x + 0.5, y - 3],
					[x + 1, y],
					[x - 1, y],
				],
				"o",
			),
		);
}

/** An arm that swells at the shoulder and the forearm, up to a broad hand whose four claws spread together. */
function drawArm(
	figure: Figure,
	shoulder: Point,
	hand: Point,
	bend: Point,
	claws: number,
	side: number,
): void {
	let middle = between(shoulder, hand, 0.46);
	let elbow: Point = [middle[0] + bend[0], middle[1] + bend[1]];
	let at = (along: number, across: number): Point =>
		reach(reach(hand, claws, along), claws + 90, across);
	figure.draw(
		shaped(
			[shoulder, between(shoulder, elbow, 0.5), elbow, between(elbow, hand, 0.42), hand],
			[6.4, 5, 2.8, 4.8, 2.8],
			"abc",
		),
	);
	figure.draw(
		...[-4.4, 0, 4.4].map((across) =>
			flat([at(2, across - 2.2), at(9.6, across * 1.5), at(2, across + 2.2)], "i"),
		),
	);
	let inner = Math.cos((claws * Math.PI) / 180) < 0 ? side : -side;
	figure.draw(
		flat([at(-3.6, -3), at(1, -6), at(4, -5.4), at(4, 5.4), at(1, 6), at(-3.6, 3)], "b"),
		ball(hand[0] - 1.4, hand[1] - 1.6, 3.6, 2.8, "a"),
		limb([at(-1.4, inner * 5), at(3, inner * 6.6)], 2, 1.4, "ab"),
	);
}

/** A horn as thick as an arm, which leaves the head sideways and turns up. */
function drawHorn(figure: Figure, [x, y]: Point, side: number): void {
	figure.draw(
		limb(
			curve([
				[x, y],
				[x + side * 7, y - 1],
				[x + side * 10, y - 8],
				[x + side * 6, y - 14],
			]),
			3.4,
			1,
			"iI",
		),
	);
}

/** Its mouth, with a light in it when it is open and two teeth when it is shut. */
function drawMouth(figure: Figure, [x, y]: Point, { isHurt, isTired, thrust }: Moment): void {
	if (thrust === 0 && !isHurt && !isTired) {
		figure.mark(pixels(["oooooo", "w....w"], Math.round(x - 3), Math.round(y)));
		return;
	}
	figure.mark(ball(x, y + 1, 4, 2.4, "o"), ball(x, y + 1.4, 2.8, 1.4, "l"));
}

/** Its head: large and dark, with nothing on it but its eyes, its mouth and the horns. */
function drawHead(figure: Figure, [x, y]: Point, moment: Moment): void {
	let { isHurt, isTired, view } = moment;
	let isSide = view === "side";
	let front = isSide ? 4 : 0;
	if (isSide) drawHorn(figure, [x - 4, y - 5], -1);
	else for (let side of [-1, 1]) drawHorn(figure, [x + side * 6, y - 5], side);
	figure.draw(ball(x, y, 10.4, 9.4, "abc"), ball(x + front, y + 4.6, isSide ? 7.4 : 7.6, 5, "bbc"));
	if (view === "up") return;
	let left = isHurt || isTired ? [".....", "ooooo"] : ["oo...", "xxoo.", "xxxxo"];
	let top = Math.round(y - 2);
	if (!isSide) figure.mark(pixels(left, Math.round(x - 7), top));
	figure.mark(
		pixels(
			left.map((row) => Array.from(row).reverse().join("")),
			Math.round(x + (isSide ? 4 : 2)),
			top,
		),
	);
	drawMouth(figure, [x + front * 1.5, y + 5], moment);
}

/** Its chest, plain and broad, with the belt of fire over a kilt. */
function drawBody(figure: Figure, [x, y]: Point, moment: Moment): void {
	let isSide = moment.view === "side";
	let wide = isSide ? 9 : 12.6;
	figure.draw(
		limb(
			[
				[x, y - 2],
				[x, y + 3],
			],
			wide,
			wide - 1.6,
			"abc",
		),
	);
	let half = isSide ? 8 : 10.4;
	figure.draw(
		flat(
			[
				[x - half, y + 8],
				[x + half, y + 8],
				[x + half + 1, y + 12.6],
				[x, y + 17],
				[x - half - 1, y + 12.6],
			],
			"z",
		),
	);
	figure.draw(
		limb(
			[
				[x - half + 0.6, y + 8.4],
				[x + half - 0.6, y + 8.4],
			],
			2.4,
			2.4,
			moment.thrust < 0 ? "yl" : "lL",
		),
	);
}

/** Where a hand is: low at rest, high over the wings as it calls, and down before it as it claws. */
function handOf(
	[x, y]: Point,
	side: number,
	{ frame, isHurt, isTired, step, thrust, view }: Moment,
): Point {
	if (view === "side")
		return choose<Point>(
			[x + 5 + step * side * 2, y + 9],
			[isHurt, [x + 10, y + 2]],
			[isTired, [x + 6, y + 13]],
			[thrust < 0, [x + 15 - (1 - side) * 5, y - 19 - frame]],
			[thrust > 0, [x + 16 + frame, y + 2 + frame * 2]],
		);
	let out = x + side * 17;
	let strike: Point =
		view === "up"
			? [x + side * (20 - frame * 2), y - 17 - frame * 2]
			: [x + side * (12 - frame * 3), y + 10 + frame * 3];
	return choose<Point>(
		[out, y + 9 + step * side],
		[isHurt, [x + side * 20, y + 2]],
		[isTired, [out, y + 13]],
		[thrust < 0, [x + side * 21, y - 18 - frame]],
		[thrust > 0, strike],
	);
}

/** Draws it in a moment. */
function drawDemon(moment: Moment): Figure {
	let { isHurt, isTired, sink, step, thrust, view } = moment;
	let figure = new Figure(FRAME.width, FRAME.height);
	let isSide = view === "side";
	let isUp = view === "up";
	let [x, y] = [FEET[0] + (isSide ? Math.round(isHurt ? -2 : thrust * 2) : 0), 34 + sink];
	let open = openOf(moment);
	let drawWings = (): void => {
		for (let side of isSide ? [-1] : [-1, 1])
			drawWing(figure, [x + side * (isSide ? 5 : 4), y - 3], side, open);
	};
	let claws = choose(180, [thrust < 0, 0], [thrust > 0 && isSide, 100], [thrust > 0 && isUp, 0]);
	let arm = (side: number): void => {
		let shoulder: Point = [x + side * (isSide ? 1.5 : 11), y - 5];
		drawArm(
			figure,
			shoulder,
			handOf([x, y], side, moment),
			isSide
				? choose<Point>([-4, 0], [thrust < 0, [5, 4]], [thrust > 0, [0, 4]])
				: [side * (thrust < 0 ? 4 : 3.4), thrust < 0 ? 5 : -1],
			isTired || isHurt ? 180 : claws,
			isSide ? -1 : side,
		);
	};
	if (!isUp) drawWings();
	if (isSide) arm(-1);
	for (let side of [-1, 1]) {
		let stride = step * side;
		let foot: Point = [
			FEET[0] + side * (isSide ? 3.4 : 6.8) + (isSide ? stride * 4 : 0),
			FEET[1] - Math.max(0, stride) * 2,
		];
		drawLeg(figure, [x + side * (isSide ? 1 : 6), y + 11], foot, isSide ? 0 : side);
	}
	if (isUp && thrust > 0) for (let side of [-1, 1]) arm(side);
	drawBody(figure, [x, y], moment);
	if (isUp) drawWings();
	let head: Point = [
		x + (isSide ? 3 : 0),
		y - 13 + (isTired ? 3 : 0) + (thrust > 0 && !isUp ? 1 : 0),
	];
	if (!isSide && !(isUp && thrust > 0)) for (let side of [-1, 1]) arm(side);
	let isRaised = thrust < 0 && !isHurt;
	if (isSide && isRaised) arm(1);
	figure.head([head[0], y - 5], () => drawHead(figure, head, moment));
	if (isSide && !isRaised) arm(1);
	return figure;
}

/** The Greater Demon. */
export const GREATER_DEMON: StyleCreature = {
	head: 52,
	drawing: {
		...FRAME,
		feet: FEET,
		shadow: 1.8,
		rest: "side",
		draw: drawDemon,
		palettes: coatsOf({
			a: "#8c80a8",
			b: "#584c74",
			c: "#342c4c",
			d: "#f07058",
			e: "#c03840",
			f: "#6c2038",
			m: "#94583c",
			M: "#583028",
			k: "#2c2434",
			z: "#a86c30",
			l: "#ff9030",
			L: "#d04820",
			y: "#fff070",
			i: "#fff0c8",
			I: "#c89c70",
			x: "#ffe040",
		}),
	},
};
