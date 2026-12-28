/**
 * The Goblin Mage: one of the goblins under a hat far too big for it, whose tip its own fire has singed. It reads its
 * spells from half a book, and the flame it calls never holds still.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Moment } from "../../creatures/creature";
import type { Point } from "../../creatures/figure";
import type { StyleCreature } from "../look";

import { coatsOf } from "../../creatures/creature";
import { ball, choose, Figure, flat, limb, pixels, shaped } from "../../creatures/figure";
import { flip } from "../../sprite";

/** The size of its drawing, its middle and the line of its feet. */
const SIZE = { width: 48, height: 48 } as const;
const MIDDLE = 24;
const FLOOR = 42;

/** Its spellbook, open on the hand, with a corner burnt away; it hangs half shut when it is out of breath. */
function drawBook(figure: Figure, [x, y]: Point, { isTired }: Moment): void {
	let wide = isTired ? 3.4 : 5.6;
	let rise = isTired ? 2.6 : 1.4;
	let at = (across: number, down: number): Point => [
		x + across * wide,
		y + down - Math.abs(across) * rise,
	];
	figure.draw(
		flat(
			[
				at(-1.12, -3),
				at(0, -2.4),
				at(0.5, -3),
				at(0.7, -1.4),
				at(1.12, -0.6),
				at(1.12, 3.4),
				at(0, 4),
				at(-1.12, 3.4),
			],
			"q",
		),
	);
	figure.mark(
		flat([at(-1, -3), at(0, -2.4), at(0, 2.6), at(-1, 2.2)], "p"),
		flat([at(0, -2.4), at(0.5, -3), at(0.7, -1.4), at(1, -0.6), at(1, 2.2), at(0, 2.6)], "p"),
		limb([at(0, -2), at(0, 2.4)], 0.5, 0.5, "P"),
		limb([at(0.5, -2.6), at(0.7, -1), at(1, 0)], 0.8, 0.8, "K"),
	);
	for (let down of [-1, 1]) figure.mark(limb([at(-0.8, down), at(-0.3, down)], 0.45, 0.45, "q"));
	figure.mark(limb([at(0.3, 1), at(0.8, 1)], 0.45, 0.45, "q"));
}

/** The flame over its hand, which leans to one side and then to the other as it grows. */
function drawFlame(figure: Figure, [x, y]: Point, { frame, thrust }: Moment): void {
	let size = 1.6 - thrust * 2.6;
	let lean = frame === 0 ? -1.6 : 1.8;
	let tongue = (share: number, key: string) =>
		flat(
			[
				[x - size * share, y - size * 0.5],
				[x - size * 0.9 * share, y - size * (0.6 + share * 0.7)],
				[x - size * 0.3 * share + lean * 0.4, y - size * (0.6 + share * 0.9)],
				[x + lean * share, y - size * (0.7 + share * 2.1)],
				[x + size * 0.6 * share, y - size * (0.6 + share)],
				[x + size * share, y - size * 0.6],
				[x + size * 0.6 * share, y],
				[x - size * 0.6 * share, y],
			],
			key,
		);
	figure.draw(tongue(1, "r"));
	figure.mark(tongue(0.68, "y"), tongue(0.36, "w"));
}

/** The smoke that leaves the tip of its hat when its fire has run out. */
function drawSmoke(figure: Figure, [x, y]: Point, frame: number): void {
	let sway = frame % 2 === 0 ? 1 : -1;
	figure.draw(ball(x + sway * 0.6, y - 2.4, 1.7, 1.5, "mM"));
	figure.draw(ball(x - sway * 1.4, y - 5.6, 1.3, 1.2, "mM"));
}

/** Its hat: a wide brim down to the eyes and a crumpled point, black where it burned. */
function drawHat(figure: Figure, [x, y]: Point, { frame, isHurt, isTired, view }: Moment): void {
	let way = view === "side" ? -1 : 1;
	let fall = choose(0, [isHurt, 2], [isTired, 3]);
	let at = (across: number, up: number): Point => [x + across * way, y - up];
	let tip = at(11, 13.6 - fall);
	figure.draw(
		flat(
			[
				at(-7, 4),
				at(-5.4, 10),
				at(-6, 12),
				at(-2.6, 16 - fall * 0.4),
				at(4, 18 - fall),
				tip,
				at(4.6, 13 - fall * 0.6),
				at(5, 9.4),
				at(7.4, 4),
			],
			"e",
		),
		flat([at(4.6, 18 - fall), tip, at(5, 13 - fall * 0.6), at(6, 15 - fall)], "K"),
	);
	figure.mark(
		limb(
			[
				[x - 5, y - 7],
				[x - 3.6, y - 11.4],
				[x - 1.4, y - 14 + fall * 0.4],
			],
			1.1,
			0.9,
			"d",
		),
		limb(
			[
				[x + 5, y - 6],
				[x + 3, y - 10],
			],
			1.2,
			0.8,
			"f",
		),
		limb([at(-4.4, 11.4), at(1, 10.4)], 0.5, 0.5, "f"),
		flat(
			[
				[x - 0.6, y - 10.6],
				[x + 3, y - 10],
				[x + 2.4, y - 6.8],
				[x - 1, y - 7.4],
			],
			"v",
		),
		pixels(["r"], Math.round(tip[0] - way * 4), Math.round(tip[1] - 2)),
	);
	figure.draw(
		limb(
			[
				[x - 10.6, y - 2.6],
				[x, y - 4.6],
				[x + 10.6, y - 2.6],
			],
			1.4,
			1.4,
			"def",
		),
	);
	if (isTired) drawSmoke(figure, tip, frame);
}

/** A long ear, which drops when it is hurt. */
function drawEar(
	figure: Figure,
	[x, y]: Point,
	side: number,
	{ isHurt, isTired, view }: Moment,
): void {
	let droop = isHurt || isTired ? 4 : 0;
	figure.draw(
		flat(
			[
				[x + side * 4, y - 2],
				[x + side * 15, y - 0.4 + droop],
				[x + side * 5, y + 4],
			],
			"b",
		),
	);
	if (view !== "up")
		figure.mark(
			limb(
				[
					[x + side * 7, y + 0.4],
					[x + side * 10.6, y - 0.4 + droop * 0.8],
				],
				0.6,
				0.6,
				"s",
			),
		);
}

/** Its face under the brim: a long nose, a grin with one tooth, and soot once its fire has gone out. */
function drawFace(figure: Figure, [x, y]: Point, { isHurt, isTired, thrust, view }: Moment): void {
	let isSide = view === "side";
	let eye = choose(["xx", "xo", "xo"], [isHurt, ["o.o", ".o.", "o.o"]], [isTired, ["cc", "oo"]]);
	let top = Math.round(y - 1.6);
	let mouth = thrust === 0 ? ["oooooo", "..w..."] : ["oooooo", "owooo."];
	if (isTired)
		figure.mark(
			ball(x + (isSide ? 2 : -4.4), y + 3.4, 2.2, 1.8, "K"),
			ball(x + (isSide ? -2 : 4.6), y + 2, 1.8, 1.6, "K"),
		);
	if (isSide) {
		figure.mark(
			pixels(flip(eye), Math.round(x + 2), top),
			pixels(
				mouth.map((row) => row.slice(0, 4)),
				Math.round(x + 2),
				Math.round(y + 3.6),
			),
		);
		figure.draw(
			limb(
				[
					[x + 5, y + 1],
					[x + 10.4, y + 2.2],
				],
				1.6,
				1,
				"ab",
			),
		);
		if (isTired) figure.mark(ball(x + 10.4, y + 2, 1.4, 1.2, "K"));
		return;
	}
	figure.mark(
		pixels(eye, Math.round(x - 2 - eye[0]!.length), top),
		pixels(flip(eye), Math.round(x + 2), top),
		pixels(mouth, Math.round(x - 3), Math.round(y + 3.6)),
	);
	figure.draw(ball(x, y + 1.6, 1.4, 2, "ab"));
	if (isTired) figure.mark(ball(x, y + 2.8, 1.2, 1, "K"));
}

/** Its head and everything on it. */
function drawHead(figure: Figure, at: Point, moment: Moment): void {
	let isSide = moment.view === "side";
	if (!isSide) for (let side of [-1, 1]) drawEar(figure, [at[0], at[1] + 1], side, moment);
	figure.draw(ball(at[0], at[1], isSide ? 6.6 : 7.2, 6, "abc"));
	if (moment.view !== "up") drawFace(figure, at, moment);
	if (isSide) drawEar(figure, [at[0] + 2, at[1] + 1], -1, moment);
	drawHat(figure, [at[0], at[1] - 1.2], moment);
}

/** Its robe, torn at the hem and mended with another cloth, over two bare feet. */
function drawRobe(figure: Figure, [x, y]: Point, { step, view }: Moment): void {
	let wide = view === "side" ? 5.6 : 7.4;
	let hem = Math.min(y + 9, FLOOR - 2);
	for (let side of [-1, 1]) {
		let foot = view === "side" ? side * 1.6 + step * side * 3 : side * 3.2;
		let way = view === "side" ? 1 : side;
		let [heel, sole] = [
			MIDDLE + foot + (view === "side" ? 0.4 : 0),
			FLOOR + 0.4 - Math.max(0, step * side) * 1.4,
		];
		figure.draw(
			shaped(
				[
					[heel, sole - 4],
					[heel, sole - 1.4],
				],
				[1.4, 1.1],
				"bc",
			),
		);
		figure.draw(
			flat(
				[
					[heel - way * 1.8, sole - 2.4],
					[heel + way * 1.6, sole - 2.4],
					[heel + way * 5, sole - 1],
					[heel + way * 4, sole],
					[heel - way * 2, sole],
				],
				"b",
			),
		);
	}
	figure.draw(
		flat(
			[
				[x - 3.6, y - 4],
				[x + 3.6, y - 4],
				[x + wide, hem - 2],
				[x + wide * 0.6, hem - 3],
				[x + wide * 0.4, hem],
				[x, hem - 2],
				[x - wide * 0.3, hem],
				[x - wide * 0.7, hem - 2.6],
				[x - wide, hem - 0.6],
			],
			"e",
		),
		flat(
			[
				[x - 3.6, y - 4],
				[x - 0.6, y - 4],
				[x - wide * 0.5, hem - 3],
				[x - wide, hem - 0.6],
			],
			"d",
		),
		flat(
			[
				[x + 2.4, y - 4],
				[x + 3.6, y - 4],
				[x + wide, hem - 2],
				[x + wide * 0.6, hem - 3],
			],
			"f",
		),
	);
	figure.mark(
		limb(
			[
				[x - 4.6, y + 1.4],
				[x + 4.6, y + 1.4],
			],
			0.8,
			0.8,
			"q",
		),
	);
	figure.mark(
		flat(
			[
				[x + 0.6, y + 3],
				[x + 3.6, y + 3.4],
				[x + 3.4, y + 6],
				[x + 0.2, y + 5.6],
			],
			"v",
		),
	);
}

/** An arm in a sleeve that opens wide over a thin wrist, bent at the elbow, with a big hand of three fingers. */
function drawArm(figure: Figure, start: Point, hand: Point, tones: string): void {
	let long = Math.hypot(hand[0] - start[0], hand[1] - start[1]) || 1;
	let [dx, dy] = [(hand[0] - start[0]) / long, (hand[1] - start[1]) / long];
	let at = (along: number, across: number): Point => [
		hand[0] + dx * along - dy * across,
		hand[1] + dy * along + dx * across,
	];
	let way = Math.sign(hand[0] - start[0]) || 1;
	let elbow: Point = [(start[0] + hand[0]) / 2 + way * 0.6, (start[1] + hand[1]) / 2 + 1.8];
	figure.draw(shaped([elbow, hand], [1.3, 1], "bc"));
	figure.draw(
		flat(
			[
				at(-0.4, -1.2),
				at(1, -2.6),
				at(3.4, -2.8),
				at(2.2, -1),
				at(4, 0),
				at(2.2, 1),
				at(3.4, 2.8),
				at(1, 2.6),
				at(-0.4, 1.2),
			],
			"a",
		),
	);
	figure.draw(
		shaped([start, elbow], [2.4, 1.7], tones),
		flat(
			[
				[elbow[0] + dy * 1.6, elbow[1] - dx * 1.6],
				at(-1.6, -3.4),
				at(-1.6, 3.4),
				[elbow[0] - dy * 1.6, elbow[1] + dx * 1.6],
			],
			tones[0]!,
		),
	);
	figure.mark(limb([at(-1.8, -2.8), at(-1.8, 2.8)], 0.8, 0.8, "f"));
}

/** Where the hand of the fire is: up beside the hat as it calls the flame, and out as it throws. */
function fireHandOf([x, y]: Point, { isHurt, isTired, step, thrust, view }: Moment): Point {
	if (view === "side")
		return choose<Point>(
			[x - 2 - step * 2, y + 4],
			[isHurt, [x - 7, y + 1]],
			[isTired, [x + 1, y + 6]],
			[thrust < 0, [x - 9, y - 3 + thrust * 3]],
			[thrust > 0, [x + 6 + thrust * 8, y - 5 + thrust * 3.4]],
		);
	let way = view === "up" ? 1 : -1;
	return choose<Point>(
		[x + way * 8, y + 3.6 + step],
		[isHurt, [x + way * 10.6, y - 1]],
		[isTired, [x + way * 7, y + 6.4]],
		[thrust < 0, [x + way * 12, y - 3 + thrust * 3]],
		[
			thrust > 0,
			view === "up"
				? [x + 11 + thrust * 2.4, y - 5 - thrust * 6]
				: [x - 7 + thrust * 4, y - 3 + thrust * 5],
		],
	);
}

/** Where the hand of the book is: before it at rest, and high as it reads aloud. */
function bookHandOf([x, y]: Point, { isTired, step, thrust, view }: Moment): Point {
	let lift = choose(1 + step * 0.5, [isTired, 6], [thrust < 0, thrust * 5]);
	if (view === "side") return [x + (thrust > 0 ? 6 : 8), y + lift + Math.max(0, thrust) * 4];
	return [x + (9.4 + Math.max(0, -thrust) * 2) * (view === "up" ? -1 : 1), y + lift];
}

/** Draws it in a moment. */
function drawMage(moment: Moment): Figure {
	let { isHurt, isTired, sink, thrust, view } = moment;
	let figure = new Figure(SIZE.width, SIZE.height);
	let isSide = view === "side";
	let isUp = view === "up";
	let push = isSide ? choose(thrust * 2, [isHurt, -2]) : 0;
	let middle: Point = [MIDDLE + push, FLOOR - 11 + sink];
	let head: Point = [
		middle[0] + (isSide ? 1 : 0),
		middle[1] - 9 + (isTired ? 1.4 : 0) + (isUp ? 0 : Math.max(0, thrust) * 1.4),
	];
	let [fire, page] = [fireHandOf(middle, moment), bookHandOf(middle, moment)];
	let from = (hand: Point): Point => [
		middle[0] + (isSide ? 0 : Math.sign(hand[0] - middle[0]) * 3.8),
		middle[1] - 2.4,
	];
	let drawPage = (): void => {
		drawArm(figure, from(page), page, "ef");
		drawBook(figure, [page[0] + (isSide ? 1.4 : 0), page[1] - 2.6], moment);
	};
	let drawFire = (): void => {
		drawArm(figure, from(fire), fire, "de");
		if (thrust < 0 && !isHurt) drawFlame(figure, [fire[0], fire[1] - 2], moment);
	};
	if (isUp) {
		drawPage();
		if (thrust > 0) drawFire();
	}
	drawRobe(figure, middle, moment);
	if (isSide) drawPage();
	figure.head([head[0], head[1] + 5], () => drawHead(figure, head, moment));
	if (view === "down") drawPage();
	if (!isUp || thrust <= 0) drawFire();
	return figure;
}

/** The Goblin Mage. */
export const GOBLIN_MAGE: StyleCreature = {
	head: 36,
	drawing: {
		...SIZE,
		feet: [MIDDLE, FLOOR],
		shadow: 0.9,
		rest: "side",
		draw: drawMage,
		palettes: coatsOf({
			a: "#b0dc58",
			b: "#68a038",
			c: "#386428",
			d: "#a8bce0",
			e: "#5c74ac",
			f: "#38446c",
			s: "#a85838",
			v: "#e0a840",
			p: "#fff0cc",
			P: "#d4b88c",
			q: "#8c4c34",
			K: "#342830",
			r: "#ff8030",
			y: "#ffd850",
			m: "#d8d4dc",
			M: "#a09cac",
			x: "#ffe860",
		}),
	},
};
