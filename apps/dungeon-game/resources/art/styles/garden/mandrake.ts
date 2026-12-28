/**
 * The Mandrake: a root with a face, short of arms and legs, whose leaves are all that shows while it sleeps. It holds
 * its breath until it is round, and then it screams.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Moment } from "../../creatures/creature";
import type { Point, Shape } from "../../creatures/figure";
import type { StyleCreature } from "../look";

import { coatsOf } from "../../creatures/creature";
import { ball, choose, Figure, flat, limb, pixels, shaped } from "../../creatures/figure";

/** The size of its drawing and the place of its feet. */
const FRAME = { width: 44, height: 40 } as const;
const FEET: Point = [22, 35];

/** What a tuft can be painted on: the figure of the monster, or the effect that hides it. */
interface Painter {
	draw: (...shapes: ReadonlyArray<Shape>) => unknown;
	mark: (...shapes: ReadonlyArray<Shape>) => unknown;
}

/** A leaf from its foot to its tip, with a vein down its middle. */
function drawLeaf(painter: Painter, [x, y]: Point, out: number, up: number): void {
	let long = Math.hypot(out, up);
	let [across, along] = [(up / long) * 2.5, (out / long) * 2.5];
	let middle: Point = [x + out * 0.55, y - up * 0.6];
	painter.draw(
		flat(
			[
				[x, y],
				[middle[0] - across, middle[1] - along],
				[x + out, y - up],
				[middle[0] + across, middle[1] + along],
			],
			out > 0 ? "e" : "d",
		),
	);
	painter.mark(
		limb(
			[
				[x, y],
				[x + out * 0.8, y - up * 0.8],
			],
			0.5,
			0.4,
			"f",
		),
	);
}

/** The tuft with a small flower in it: how far its leaves are open and how high they stand. */
export function drawTuft(painter: Painter, [x, y]: Point, open: number, tall: number): void {
	for (let [out, up] of [
		[-4, 9],
		[4.4, 8.4],
		[-9, 5],
		[9, 4.6],
	] as const)
		drawLeaf(painter, [x, y], out * open, up * tall);
	drawLeaf(painter, [x, y + 0.6], -5 * open, 3 * tall);
	drawLeaf(painter, [x, y + 0.6], 5.4 * open, 2.6 * tall);
	let flower: Point = [x + 0.6, y - 4.4 * tall];
	painter.draw(
		...[
			[-1.8, 0],
			[1.8, 0],
			[0, -1.8],
			[0, 1.6],
		].map(([across, down]) => ball(flower[0] + across!, flower[1] + down!, 1.5, 1.5, "p")),
	);
	painter.mark(ball(flower[0], flower[1], 1, 1, "y"));
}

/** Its mouth: a small round one at rest, shut while it holds its breath, and most of its face as it screams. */
function drawMouth(figure: Figure, [x, y]: Point, { isHurt, isTired, thrust, view }: Moment): void {
	if (thrust < 0 && !isHurt) {
		figure.mark(pixels([".oo.", "o..o"], Math.round(x - 2), Math.round(y)));
		return;
	}
	let size = choose(1.5, [thrust > 0, 2.4 + thrust * 1.8], [isHurt, 2], [isTired, 2.2]);
	let wide = size * (view === "side" ? 0.7 : 0.95);
	figure.mark(ball(x, y + 1, wide + 0.4, size + 0.6, "o"), ball(x, y + 1, wide - 0.2, size, "k"));
	if (thrust > 0) figure.mark(ball(x - 0.4, y + size - 0.6, wide * 0.7, size * 0.35, "t"));
}

/** Its eyes: wide and worried, squeezed as it swells, and shut as it screams. */
function drawEyes(figure: Figure, [x, y]: Point, moment: Moment): void {
	let { isHurt, isTired, thrust, view } = moment;
	let left = choose(
		["xx", "xo"],
		[isHurt, ["o.", ".o", "o."]],
		[isTired, ["..", "oo"]],
		[thrust > 0, ["o.", ".o", "o."]],
		[thrust < 0, ["oo", ".o"]],
	);
	let right = left.map((row) => Array.from(row).reverse().join(""));
	let top = Math.round(y - 2);
	if (view === "side") figure.mark(pixels(right, Math.round(x + 2), top));
	else figure.mark(pixels(left, Math.round(x - 5), top), pixels(right, Math.round(x + 3), top));
}

/** The head: the thick end of the root, with the rings of its years and cheeks that fill as it swells. */
function drawHead(figure: Figure, [x, y]: Point, moment: Moment): void {
	let { frame, isHurt, isTired, step, thrust, view } = moment;
	let isSide = view === "side";
	let swell = isHurt ? 0 : Math.max(0, -thrust);
	let scream = Math.max(0, thrust);
	let front = isSide ? 3 : 0;
	figure.draw(
		ball(x, y, 7.6 + swell * 2, 6.8 + swell * 1.4 + scream, "abc"),
		...(swell > 0 && view !== "up"
			? (isSide ? [4] : [-6, 6]).map((side) => ball(x + side, y + 3, 4.6, 4, "abc"))
			: []),
	);
	for (let [across, down] of [
		[-4, -4],
		[3, -5],
		...(view === "up"
			? [
					[-2, 1],
					[2, 3],
					[-4, 4],
				]
			: []),
	])
		figure.mark(pixels(["ccc"], Math.round(x + across!), Math.round(y + down!)));
	if (view !== "up") {
		drawEyes(figure, [x + front * 0.6, y - 0.4], moment);
		drawMouth(figure, [x + front * 1.6, y + 2], moment);
		if (swell > 0 && !isSide)
			figure.mark(ball(x - 7, y + 2.6, 1.6, 1.1, "t"), ball(x + 7, y + 2.6, 1.6, 1.1, "t"));
	}
	let sway = step * 0.4 + (frame % 2) * 0.4;
	let open = choose(1, [isHurt, 1.1], [isTired, 1.25], [scream > 0, 1.2], [swell > 0, 0.8]);
	let tall = choose(1, [isTired, 0.3], [isHurt, 0.7], [scream > 0, 1.25], [swell > 0, 1.15]);
	drawTuft(figure, [x + sway, y - 5.6 - swell - scream * 0.8], open, tall);
}

/** A root for a limb: thick where it grows, pinched at a node, and split at its end into three pointed ones. */
function drawStub(figure: Figure, from: Point, to: Point): void {
	let long = Math.hypot(to[0] - from[0], to[1] - from[1]) || 1;
	let [dx, dy] = [(to[0] - from[0]) / long, (to[1] - from[1]) / long];
	let at = (along: number, across: number): Point => [
		to[0] + dx * along - dy * across,
		to[1] + dy * along + dx * across,
	];
	figure.draw(
		flat(
			[at(-1, -1.8), at(2.4, -4), at(1.4, -1), at(4.4, 0), at(1.4, 1), at(2.4, 4), at(-1, 1.8)],
			"b",
		),
		shaped([from, at(-long * 0.45, 0.8), at(-0.4, 0)], [2.9, 1.4, 2.3], "abc"),
	);
}

/** A collar of leaves around its waist, like a skirt. */
function drawSkirt(figure: Figure, [x, y]: Point, half: number): void {
	for (let share of [-0.9, 0.9, -0.35, 0.35])
		figure.draw(
			flat(
				[
					[x + half * share - 2.4, y],
					[x + half * share + 2.4, y],
					[x + half * share * 1.35 + 1, y + 5],
				],
				share < 0 ? "d" : "e",
			),
		);
	figure.draw(
		limb(
			[
				[x - half, y],
				[x + half, y],
			],
			1.1,
			1.1,
			"ef",
		),
	);
}

/** Draws it in a moment: its short arms hang, press its cheeks as it swells, and open wide as it screams. */
function drawMandrake(moment: Moment): Figure {
	let { isHurt, isTired, sink, step, thrust, view } = moment;
	let figure = new Figure(FRAME.width, FRAME.height);
	let isSide = view === "side";
	let swell = isHurt ? 0 : Math.max(0, -thrust);
	let x = 22 - (isSide && isHurt ? 2 : 0) + (isSide ? thrust : 0);
	let y = 24.6 + sink;
	for (let side of [-1, 1]) {
		let apart = isSide ? 2.4 + step * side * 2 : 4.4;
		drawStub(
			figure,
			[x + side * (isSide ? 1 : 2.6), y + 3],
			[22 + side * apart, 32 - Math.max(0, step * side) * 1.6],
		);
	}
	let half = (isSide ? 4.6 : 5.6) + swell * 1.6;
	let body = (): void => {
		figure.draw(ball(x, y + 0.6, half, 5.4 + swell * 0.6, "abc"));
		drawSkirt(figure, [x, y + 2], half - 1);
	};
	let arms = (): void => {
		for (let side of isSide ? [1] : [-1, 1]) {
			let shoulder: Point = [x + side * (isSide ? -1 : half - 0.6), y - (isSide ? 0 : 1.4)];
			let [out, up] = choose<Point>(
				[isSide ? 3 : 4.6, -3.4 + step * side],
				[isHurt, [isSide ? -4 : 5.4, 2]],
				[isTired, [2.6, -4.4]],
				[thrust < 0, isSide ? [4, -1.4] : [3.4, 1.6]],
				[thrust > 0, [isSide ? -5 : 6, 4]],
			);
			drawStub(figure, shoulder, [shoulder[0] + side * out, shoulder[1] - up]);
		}
	};
	body();
	if (!isSide) arms();
	let head: Point = [x + (isSide ? 0.6 : 0), y - 8.4 + (isTired ? 2 : 0) - swell];
	figure.head([x, y - 4], () => drawHead(figure, head, moment));
	if (isSide) arms();
	return figure;
}

/** The Mandrake. */
export const MANDRAKE: StyleCreature = {
	head: 33,
	hint: "garden/mandrake-hidden",
	drawing: {
		...FRAME,
		feet: FEET,
		shadow: 0.8,
		rest: "side",
		draw: drawMandrake,
		palettes: coatsOf({
			a: "#f0cc98",
			b: "#c89460",
			c: "#8c5c44",
			d: "#98d060",
			e: "#549840",
			f: "#2c6038",
			p: "#c890f0",
			y: "#ffe070",
			k: "#401c30",
			t: "#e07870",
			x: "#ffffff",
		}),
	},
};
