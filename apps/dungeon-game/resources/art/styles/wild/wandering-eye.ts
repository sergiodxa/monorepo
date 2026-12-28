/**
 * The Wandering Eye: a single eye in the air under a heavy lid, with its nerves behind it as a fin that waves. The
 * lid rests almost shut, so an open eye is always a warning.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Moment } from "../../creatures/creature";
import type { Point, Shape } from "../../creatures/figure";
import type { StyleCreature } from "../look";

import { coatsOf } from "../../creatures/creature";
import { ball, choose, curve, Figure, limb, pixels } from "../../creatures/figure";

/** The room it is drawn in, and half of the width of its orb. */
const FRAME = { width: 48, height: 42 } as const;
const FEET: Point = [24, 36];
const ORB = 10.4;

/** The veins of its back, each as its bend and its end from the middle of the orb. */
const VEINS: ReadonlyArray<readonly [bend: Point, end: Point]> = [
	[
		[-4, 1],
		[-8, -2],
	],
	[
		[-2, -2],
		[-5, -5],
	],
	[
		[2.6, -2],
		[3, -5],
	],
	[
		[4, 1],
		[8, -1],
	],
	[
		[4, 3],
		[7, 5],
	],
	[
		[-4, 4],
		[-7, 5],
	],
];

/** The part of a shape on one side of a line. */
function clip(shape: Shape, isKept: (x: number, y: number) => boolean): Shape {
	return Object.assign((x: number, y: number) => (isKept(x, y) ? shape(x, y) : null), {
		box: shape.box!,
	});
}

/** How open its lid is, from 0 to 1. */
function openness({ frame, isHurt, isTired, step, thrust }: Moment): number {
	if (isHurt) return 0;
	if (isTired) return 0.16 - frame * 0.06;
	if (thrust === 0) return 0.42 + Math.abs(step) * 0.08 - frame * 0.03;
	return thrust < 0 ? 0.7 - thrust * 0.3 : 1;
}

/** The fin: a band of nerves that waves from its root to its forked end, with a dark line along it. */
function drawFin(figure: Figure, root: Point, moment: Moment): void {
	let { frame, isTired, step, thrust, view } = moment;
	let wave = (frame % 2 === 0 ? 1.6 : -1.6) + step * 1.4;
	let drop = isTired ? 5 : 0;
	let blown = Math.max(0, thrust) * 3;
	let at = (x: number, y: number): Point => [root[0] + x, root[1] + y];
	let ends: Record<Moment["view"], Point[]> = {
		side: [at(0, 0), at(-5, 2 + wave * 0.6 + drop * 0.4), at(-10 - blown, -1 - wave + drop)],
		down: [at(0, 0), at(5 + wave * 0.4, 4), at(10 + wave, 1 + drop * 0.4 - blown)],
		up: [at(0, 0), at(5, 4.6 + wave * 0.5), at(11 + blown * 0.5, 2 - wave + drop)],
	};
	let line = curve(ends[view]);
	let [tip, before] = [line.at(-1)!, line.at(-3)!];
	let [dx, dy] = [tip[0] - before[0], tip[1] - before[1]];
	let lobe = (side: number): Point => [
		tip[0] + dx * 0.8 - dy * side * 1.1,
		tip[1] + dy * 0.8 + dx * side * 1.1,
	];
	let hem = [lobe(1), lobe(-1)] as const;
	figure.draw(limb([tip, hem[0]], 2.4, 0.9, "e"), limb([tip, hem[1]], 2.4, 0.9, "de"));
	figure.draw(limb(line, 2, 2.8, "de"));
	figure.mark(limb([...line, hem[0]], 0.5, 0.5, "f"), limb([tip, hem[1]], 0.5, 0.5, "f"));
}

/** The iris with its pupil, which shrinks to a point as the ray gathers in it. */
function drawIris(figure: Figure, [x, y]: Point, { thrust, view }: Moment): void {
	let isLit = thrust !== 0;
	let flat = view === "side" ? 0.56 : 1;
	figure.mark(ball(x, y, 6.2 * flat, 6.2, "o"), ball(x, y, 5.4 * flat, 5.4, isLit ? "x" : "y"));
	figure.mark(ball(x - flat, y - 1, 3.6 * flat, 3.4, isLit ? "w" : "x"));
	let pupil = isLit ? 1.6 : 2.7;
	figure.mark(ball(x, y, Math.max(1, pupil * flat), pupil, "o"));
	if (!isLit) figure.mark(pixels(["ww", "w."], Math.round(x - 3 * flat), Math.round(y - 3)));
}

/** The lids: the upper one hangs by how shut it is, and the skin goes around the orb where it has no front. */
function drawLids(figure: Figure, [x, y]: Point, moment: Moment): void {
	let isSide = moment.view === "side";
	let open = openness(moment);
	let skin = ball(x, y, ORB + 1, ORB + 1, "abc");
	let brow = y - 6.4 * open + (1 - open) * 4.6;
	let cheek = y + 5.2 + open * 2;
	let turned = isSide ? x + 4 : x;
	let bend = (column: number): number => ((column - turned) / ORB) ** 2;
	let isBack = (column: number, row: number): boolean =>
		isSide && column < x - 3.4 - ((row - y) / ORB) ** 2 * 3;
	let isUnder = (column: number): number => brow + bend(column) * 3 * (open - 0.4);
	figure.draw(clip(skin, (column, row) => row > cheek - bend(column) * 3 || isBack(column, row)));
	figure.draw(clip(skin, (column, row) => row < isUnder(column) || isBack(column, row)));
	let fold = brow - 3.4;
	figure.mark(
		limb(
			curve([
				[turned - 5, fold + 1],
				[turned, fold],
				[turned + (isSide ? 4 : 5), fold + 1],
			]),
			0.55,
			0.55,
			"c",
		),
	);
}

/** Its back: the bare orb under the edge of the lid, with the veins that meet where the fin starts. */
function drawBack(figure: Figure, [x, y]: Point): void {
	let root: Point = [x, y + 4];
	for (let [bend, end] of VEINS)
		figure.mark(limb([root, [x + bend[0], y + bend[1]], [x + end[0], y + end[1]]], 0.8, 0.4, "v"));
	let skin = ball(x, y, ORB + 1, ORB + 1, "abc");
	figure.draw(clip(skin, (column, row) => row < y - 5.6 + ((column - x) / ORB) ** 2 * 5));
	figure.draw(ball(root[0], root[1], 2, 1.8, "vV"));
}

/** Draws it in a moment: it leans back as it opens, and forward as the ray leaves. */
function drawEye(moment: Moment): Figure {
	let { isHurt, isTired, sink, thrust, view } = moment;
	let figure = new Figure(FRAME.width, FRAME.height);
	let isSide = view === "side";
	let push = choose(thrust * 2, [isHurt, -3]);
	let ahead = push * 0.5 * (view === "up" ? -1 : 1);
	let at: Point = [
		FEET[0] + (isSide ? push + 2 : 0),
		20 + sink * (isTired ? 1.4 : 1) + (isSide ? 0 : ahead),
	];
	if (isSide) drawFin(figure, [at[0] - 8.6, at[1] + 1], moment);
	if (view === "down") drawFin(figure, [at[0] + 5, at[1] + 7], moment);
	figure.head(at, () => {
		figure.draw(ball(at[0], at[1], ORB, ORB, "gGH"));
		if (view === "up") {
			drawBack(figure, at);
			return;
		}
		if (!isHurt) drawIris(figure, [at[0] + (isSide ? 5.6 : 0), at[1] + 0.6], moment);
		drawLids(figure, at, moment);
	});
	if (view === "up") drawFin(figure, [at[0], at[1] + 5], moment);
	return figure;
}

/** The Wandering Eye. */
export const WANDERING_EYE: StyleCreature = {
	head: 40,
	drawing: {
		...FRAME,
		feet: FEET,
		shadow: 0.9,
		lift: 12,
		rest: "side",
		draw: drawEye,
		palettes: coatsOf({
			a: "#c89cd8",
			b: "#8c5ca8",
			c: "#543470",
			d: "#a8ecdc",
			e: "#50a8b0",
			f: "#286078",
			v: "#d8646c",
			V: "#a04c68",
			g: "#fffaec",
			G: "#e4d8d0",
			H: "#a898ac",
			x: "#ffd848",
			y: "#d08428",
		}),
	},
};
