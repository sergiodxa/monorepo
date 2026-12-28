/**
 * The Minotaur that roams the halls once the first of them has fallen: a younger kin with short horns, hanging ears
 * and a pale blaze down its face, in the belt of a porter. It scrapes the floor with a hoof and runs bent in two.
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

/** The size of its drawing and the place of its feet. */
const FRAME = { width: 68, height: 56 } as const;
const FEET: Point = [34, 50];

/** How far it is bent over its charge, from 0 to 1. */
function leanOf({ isHurt, thrust }: Moment): number {
	return isHurt ? 0 : Math.abs(thrust);
}

/** The middle between two joints, where a muscle swells. */
function halfway([fromX, fromY]: Point, [toX, toY]: Point): Point {
	return [(fromX + toX) / 2, (fromY + toY) / 2];
}

/** The angle from a joint to the next, in degrees from the top. */
function angleTo([fromX, fromY]: Point, [toX, toY]: Point): number {
	return (Math.atan2(toY - fromY, toX - fromX) * 180) / Math.PI + 90;
}

/** The hind leg of a bull: a heavy haunch, a hock bent backwards, and a tuft of pale hair over a split hoof. */
function drawLeg(figure: Figure, hip: Point, [x, y]: Point, bend: number, isSide: boolean): void {
	let middle = halfway(hip, [x, y]);
	let knee: Point = isSide
		? [middle[0] + 2.4, middle[1] - 1]
		: [middle[0] + bend * 1.6, middle[1] - 0.6];
	let hock: Point = isSide ? [x - 2.4, y - 5] : [x + bend * 0.4, y - 4.6];
	figure.draw(shaped([hip, knee, hock, [x, y - 2.4]], [5, 4, 1.9, 2.2], "bcc"));
	let toe = isSide ? 4.6 : 3.8;
	figure.draw(
		flat(
			[
				[x - 2.4, y - 2.6],
				[x + 2.4, y - 2.6],
				[x + toe, y + 0.6],
				[x - 3.6, y + 0.6],
			],
			"K",
		),
	);
	figure.mark(
		limb(
			[
				[x + (isSide ? 1.6 : 0), y - 1.4],
				[x + (isSide ? 2 : 0), y + 0.6],
			],
			0.5,
			0.5,
			"o",
		),
	);
	figure.draw(
		flat(
			[
				[x - 2, y - 5],
				[x + 2, y - 5],
				[x + 3.4, y - 1.8],
				[x + 1.2, y - 2.4],
				[x, y - 1],
				[x - 1.4, y - 2.4],
				[x - 3.6, y - 1.6],
			],
			"f",
		),
	);
}

/** A porter's arm: a great shoulder, a narrow elbow, a forearm that fills its leather band, and a square fist. */
function drawArm(
	figure: Figure,
	[from, bend, end]: readonly [Point, Point, Point],
	thumb: number,
): void {
	let angle = angleTo(bend, end);
	let at = (along: number, across: number): Point =>
		reach(reach(end, angle, along), angle + 90, across * thumb);
	figure.draw(
		flat(
			[at(-1, -2.4), at(-1, 2.4), at(1, 4.2), at(4, 3.6), at(4.8, 1), at(4.6, -3), at(1, -3.6)],
			"b",
		),
		flat([at(0.4, 1.4), at(1, 4.2), at(4, 3.6), at(3, 0.4)], "a"),
	);
	figure.draw(
		shaped(
			[from, halfway(from, bend), bend, halfway(bend, end), end],
			[4, 3.1, 1.9, 3.3, 1.9],
			"abc",
		),
	);
	figure.draw(flat([at(-3.6, -3.5), at(-3.6, 3.5), at(-0.6, 2.6), at(-0.6, -2.6)], "k"));
	figure.mark(flat([at(-3.6, -3.5), at(-3.6, 3.5), at(-2.6, 3.2), at(-2.6, -3.2)], "y"));
}

/** A horn from its root: out, forward and up, no longer than its ear. */
function drawHorn(figure: Figure, [x, y]: Point, side: number, isSide: boolean): void {
	let line: Point[] = isSide
		? [
				[x, y],
				[x + 6, y - 1.6],
				[x + 9.4, y - 7.6],
			]
		: [
				[x, y],
				[x + side * 5.4, y - 1],
				[x + side * 5.6, y - 6.6],
			];
	figure.draw(limb(curve(line), 2.3, 0.6, "hhH"));
}

/** Its two eyes: shut in pain, heavy when tired, and red under the brow as it charges. */
function drawEyes(figure: Figure, [x, y]: Point, moment: Moment): void {
	let { isHurt, isTired, view } = moment;
	let left = choose(["oo.", "xxo"], [isHurt, ["oo.", ".oo"]], [isTired, ["...", "ooo"]]);
	let right = left.map((row) => Array.from(row).reverse().join(""));
	let top = Math.round(y - 2);
	if (view === "side") figure.mark(pixels(right, Math.round(x + 1), top));
	else figure.mark(pixels(left, Math.round(x - 5), top), pixels(right, Math.round(x + 2), top));
}

/** The muzzle with its nostrils and the brass ring. */
function drawMuzzle(figure: Figure, [x, y]: Point, { thrust, view }: Moment): void {
	let isSide = view === "side";
	figure.draw(ball(x, y, isSide ? 4 : 5, 3.6, "dde"));
	figure.mark(
		pixels(isSide ? ["oo"] : ["oo..oo"], Math.round(x - (isSide ? -1 : 3)), Math.round(y - 1)),
	);
	if (thrust > 0)
		figure.mark(pixels(["oooo"], Math.round(x - (isSide ? 1 : 2)), Math.round(y + 2)));
	let ring: Point = [x + (isSide ? 2.6 : 0), y + 2.4];
	figure.draw(ball(ring[0], ring[1] + 0.8, 1.9, 1.9, "yyY"));
	figure.mark(ball(ring[0], ring[1] + 0.8, 0.7, 0.7, "o"));
}

/** The head: a wide brow with a forelock and a blaze, between ears that hang. */
function drawHead(figure: Figure, [x, y]: Point, moment: Moment): void {
	let { isHurt, isTired, view } = moment;
	let isSide = view === "side";
	let droop = isHurt || isTired ? 3 : 0.6;
	for (let side of isSide ? [-1] : [-1, 1])
		figure.draw(
			limb(
				[
					[x + side * 5, y - 2],
					[x + side * 11, y + droop],
				],
				2.5,
				1.3,
				"bc",
			),
		);
	if (isSide) drawHorn(figure, [x - 1, y - 5.6], 1, true);
	else for (let side of [-1, 1]) drawHorn(figure, [x + side * 4, y - 4.4], side, false);
	figure.draw(ball(x, y - 0.6, 6.6, 6.2, "abc"));
	if (view === "up") {
		figure.draw(
			flat(
				[
					[x - 3, y - 5],
					[x, y - 8],
					[x + 3, y - 5],
					[x + 2, y - 1],
					[x + 2.6, y + 1],
					[x, y + 5],
					[x - 2.6, y + 1],
					[x - 2, y - 1],
				],
				"f",
			),
		);
		return;
	}
	let front = isSide ? 4 : 0;
	figure.draw(ball(x + front, y + 2, 4.6, 4.6, "abc"));
	figure.mark(
		flat(
			[
				[x + front - 1.4, y - 5],
				[x + front + 1.4, y - 5],
				[x + front * 1.4 + 1, y + 2],
				[x + front * 1.4 - 1, y + 2],
			],
			"d",
		),
	);
	drawMuzzle(figure, [x + front * 1.6, y + 5], moment);
	drawEyes(figure, [x + front * 0.9, y], moment);
	if (isSide) drawHorn(figure, [x + 1, y - 4.4], 1, true);
	figure.draw(
		flat(
			[
				[x - 4 - front * 0.5, y - 5],
				[x - front * 0.4, y - 8.4],
				[x + 4 - front * 0.4, y - 5],
				[x + 1.4 - front * 0.4, y - 2.4],
				[x - 1 - front * 0.6, y - 3.6],
			],
			"f",
		),
	);
}

/** The wide belt with a square buckle, and the cloth to its knees. */
function drawClothes(figure: Figure, [x, y]: Point, half: number, view: Moment["view"]): void {
	figure.draw(
		flat(
			[
				[x - half, y],
				[x + half, y],
				[x + half + 0.4, y + 6],
				[x + half * 0.4, y + 5],
				[x, y + 7.6],
				[x - half * 0.4, y + 5],
				[x - half - 0.4, y + 6],
			],
			"q",
		),
	);
	figure.mark(
		limb(
			[
				[x - half, y + 4.2],
				[x + half, y + 4.2],
			],
			0.6,
			0.6,
			"r",
		),
	);
	figure.draw(
		limb(
			[
				[x - half + 0.6, y],
				[x + half - 0.6, y],
			],
			2.1,
			2.1,
			"kkK",
		),
	);
	if (view === "up") return;
	let front = view === "side" ? 3 : 0;
	figure.draw(
		flat(
			[
				[x + front - 2, y - 2],
				[x + front + 2, y - 2],
				[x + front + 2, y + 2],
				[x + front - 2, y + 2],
			],
			"y",
		),
	);
	figure.mark(pixels(["oo"], Math.round(x + front - 1), Math.round(y - 0.4)));
}

/** The tail with a tuft at its end, straight as it runs. */
function drawTail(
	figure: Figure,
	[x, y]: Point,
	way: number,
	{ frame, step, thrust }: Moment,
): void {
	let run = Math.max(0, thrust);
	let end: Point = [x + way * (8 + run * 3), y + 9 - run * 11 + step + (frame % 2)];
	figure.draw(
		limb(curve([[x, y], [x + way * 5, y + 1 - run * 3], end]), 1.2, 0.9, "bc"),
		ball(end[0], end[1] + 0.6, 2, 2.4, "f"),
	);
}

/** The strap that crosses its chest and its back. */
function drawStrap(figure: Figure, from: Point, to: Point): void {
	figure.draw(limb([from, to], 1.1, 1.1, "kK"));
}

/** It from the front or from behind, whose chest comes down with the head as it bends. */
function drawFacing(figure: Figure, moment: Moment): void {
	let { isHurt, isTired, sink, step, thrust, view } = moment;
	let isUp = view === "up";
	let lean = leanOf(moment);
	let run = Math.max(0, thrust);
	let hip = 38 + sink;
	let chest: Point = [34, 28 + sink + lean * 3 + (isTired ? 2 : 0)];
	let stride = thrust > 0 ? choose(1, [thrust === 1, -1]) : step;
	for (let side of [-1, 1]) {
		let scrape = thrust < 0 && side > 0 ? 1 : 0;
		drawLeg(
			figure,
			[34 + side * 4, hip],
			[34 + side * (5.6 + scrape), 49.4 - Math.max(0, stride * side) * 2.6 - scrape * 3.4],
			side,
			false,
		);
	}
	let head: Point = [34, chest[1] - 11 + (isUp ? lean * 2 : lean * 6) + (isTired ? 3 : 0)];
	let drawTop = (): void => {
		figure.head([34, chest[1] - 5], () => drawHead(figure, head, moment));
	};
	if (isUp) drawTop();
	figure.draw(ball(34, hip - 2, 7.6, 6, "abc"), ball(34, chest[1], 10.6, 8, "abc"));
	drawStrap(figure, [27, chest[1] - 5], [40, hip - 4]);
	drawClothes(figure, [34, hip - 1], 7.6, view);
	if (isUp) drawTail(figure, [34, hip + 1], 1, moment);
	for (let side of [-1, 1]) {
		let swing = run > 0 ? stride * side * 2 : step * side;
		let shoulder: Point = [34 + side * 10.4, chest[1] - 3];
		let out = choose(1.4, [isHurt, 6], [lean > 0, 4]);
		drawArm(
			figure,
			[
				shoulder,
				[shoulder[0] + side * (out * 0.7 + 4), chest[1] + 2.4],
				[
					shoulder[0] + side * (out + 0.4),
					chest[1] + choose(9, [isHurt, 7], [isTired, 11.4]) + swing,
				],
			],
			side,
		);
	}
	if (!isUp) drawTop();
}

/** It from the side: upright at rest, and level with the floor as it runs, its fists behind. */
function drawSide(figure: Figure, moment: Moment): void {
	let { isHurt, isTired, sink, step, thrust } = moment;
	let lean = leanOf(moment);
	let run = Math.max(0, thrust);
	let hip: Point = [31 - lean * 3, 38 + sink - run];
	let chest: Point = [
		33 + lean * 7 - (isHurt ? 3 : 0) + (isTired ? 2 : 0),
		28 + sink + lean * 3 + (isTired ? 2 : 0),
	];
	let stride = thrust > 0 ? choose(2, [thrust === 1, -2]) : step;
	let scrape = Math.max(0, -thrust);
	let back = choose(0, [lean > 0, lean]);
	let arm = (away: number, swing: number): void => {
		let shoulder: Point = [chest[0] + away, chest[1] - 3];
		drawArm(
			figure,
			[
				shoulder,
				[shoulder[0] - 2.6 - back * 4, shoulder[1] + 6 - run - back * 3],
				[
					shoulder[0] + 3 - back * 13 + swing - (isHurt ? 4 : 0),
					chest[1] + 8 - back * 3 + (isTired ? 3 : 0),
				],
			],
			1,
		);
	};
	drawTail(figure, [hip[0] - 5, hip[1]], -1, moment);
	arm(3, -step * 2);
	drawLeg(
		figure,
		[hip[0] + 1, hip[1]],
		[32 + stride * 3.4 + run * 2, 49.4 - Math.max(0, stride)],
		1,
		true,
	);
	drawLeg(
		figure,
		[hip[0] - 1, hip[1]],
		[30 - stride * 3.4 - scrape * 7, 49.4 - Math.max(0, -stride) - scrape * 1.6],
		1,
		true,
	);
	figure.draw(limb([hip, chest], 6.4, 7.8, "abc"), ball(chest[0] - 1, chest[1] - 1, 8, 7.4, "abc"));
	drawStrap(figure, [chest[0] - 3, chest[1] - 6], [hip[0] + 5, hip[1] - 5]);
	drawClothes(figure, [hip[0], hip[1] - 1], 6, "side");
	let head: Point = [
		chest[0] + 4 + lean * 5,
		chest[1] - 10 + lean * 9 - run * 3 + (isTired ? 4 : 0),
	];
	figure.head([chest[0], chest[1] - 4], () => drawHead(figure, head, moment));
	arm(-1, step * 2);
}

/** Draws it in a moment. */
function drawMinotaur(moment: Moment): Figure {
	let figure = new Figure(FRAME.width, FRAME.height);
	if (moment.view === "side") drawSide(figure, moment);
	else drawFacing(figure, moment);
	return figure;
}

/** The common Minotaur. */
export const COMMON_MINOTAUR: StyleCreature = {
	head: 43,
	drawing: {
		...FRAME,
		feet: FEET,
		shadow: 1.6,
		rest: "side",
		draw: drawMinotaur,
		palettes: coatsOf({
			a: "#c8a078",
			b: "#90684c",
			c: "#5c4038",
			d: "#f4e4cc",
			e: "#c4a48c",
			f: "#e0b060",
			h: "#f8f0dc",
			H: "#a8a098",
			k: "#8c5440",
			K: "#4c2c30",
			q: "#4c7c78",
			r: "#a0c8b0",
			y: "#e8c060",
			Y: "#98702c",
			x: "#ff8038",
		}),
	},
};
