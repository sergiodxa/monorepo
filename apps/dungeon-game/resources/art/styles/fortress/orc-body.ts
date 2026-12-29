/**
 * What the orcs of the mine share: a stout body on short legs, a heavy jaw with two small tusks, a braid down the
 * back, and the colors of their skin and their leather. Each one brings its own headgear and its arms.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Moment } from "../../creatures/creature";
import type { Figure, Point } from "../../creatures/figure";

import { ball, choose, flat, limb, pixels, reach, shaped } from "../../creatures/figure";
import { drawEyes } from "../../creatures/human";

/** The room they are drawn in. */
export const ORC_FRAME = { width: 60, height: 50 } as const;
export const ORC_FEET: Point = [30, 42];

/** An ear, short and torn at its tip, that points out and down. */
function drawEar(figure: Figure, [x, y]: Point, side: number, droop: number): void {
	figure.draw(
		flat(
			[
				[x + side * 4.6, y - 2],
				[x + side * 11, y - 1.4 + droop],
				[x + side * 9, y + 0.6 + droop],
				[x + side * 9.4, y + 2 + droop],
				[x + side * 5, y + 3],
			],
			side < 0 ? "a" : "b",
		),
	);
}

/** The jaw, wider than the brow, with a tusk on each side that goes over the lip. */
function drawJaw(figure: Figure, [x, y]: Point, { isTired, thrust, view }: Moment): void {
	let isSide = view === "side";
	let gape = choose(0, [isTired, 1], [thrust > 0, 1.2]);
	let front = isSide ? 2.6 : 0;
	figure.draw(ball(x + front, y + 4 + gape * 0.5, isSide ? 5 : 6.2, 3.6 + gape * 0.5, "abc"));
	let line = Math.round(y + 5);
	if (isSide) {
		figure.mark(pixels(["oooo"], Math.round(x + 3.4), line));
		figure.mark(pixels([".w", "ww"], Math.round(x + 5), line - 2));
		return;
	}
	figure.mark(pixels(gape > 0 ? ["oooooo", ".oooo."] : ["oooooo"], Math.round(x - 3), line));
	figure.mark(
		pixels(["w.", "ww"], Math.round(x - 5), line - 1),
		pixels([".w", "ww"], Math.round(x + 3), line - 1),
	);
}

/** The braid down its back, tied at its end. */
function drawBraid(figure: Figure, [x, y]: Point, { step, view }: Moment): void {
	let isUp = view === "up";
	let root: Point = isUp ? [x, y + 2] : [x - 5.4, y + 1];
	for (let [index, size] of [2.2, 2, 1.7].entries())
		figure.draw(
			ball(
				root[0] + step * index * 0.5 - (isUp ? 0 : index * 0.5),
				root[1] + index * 2.7,
				size,
				size * 0.9,
				"hH",
			),
		);
	figure.mark(ball(root[0] + step - (isUp ? 0 : 1), root[1] + 7.4, 1.2, 0.8, "y"));
}

/** Draws the head of an orc around its middle: ears, brow, jaw, eyes and braid, for a headgear to go over. */
export function drawOrcHead(figure: Figure, [x, y]: Point, moment: Moment): void {
	let { isHurt, view } = moment;
	let droop = isHurt ? 2.6 : 0;
	let isSide = view === "side";
	if (isSide) drawBraid(figure, [x, y], moment);
	else for (let side of [-1, 1]) drawEar(figure, [x, y], side, droop);
	figure.draw(ball(x, y, 6.8, 6, "abc"));
	if (view === "up") return;
	drawJaw(figure, [x, y], moment);
	figure.draw(ball(x + (isSide ? 6.6 : 0), y + 2, isSide ? 1.6 : 1.9, 1.3, "ab"));
	drawEyes(figure, [x + (isSide ? 2 : 0), y - 1], moment, ["ooo", "xxo"], isSide ? 1 : 2);
	if (isSide) drawEar(figure, [x + 1, y], -1, droop);
}

/** Draws the braid over the back of a headgear, when it is seen from behind. */
export function drawOrcNape(figure: Figure, at: Point, moment: Moment): void {
	if (moment.view === "up") drawBraid(figure, at, moment);
}

/** The jerkin with its wide belt, and a pad of fur over the shoulders. */
function drawJerkin(figure: Figure, [x, y]: Point, { view }: Moment): void {
	let isSide = view === "side";
	let wide = isSide ? 6.4 : 7.6;
	figure.draw(
		flat(
			[
				[x - wide + 1, y + 2],
				[x + wide - 1, y + 2],
				[x + wide, y + 6.4],
				[x + 2, y + 5.4],
				[x - 2, y + 5.4],
				[x - wide, y + 6.4],
			],
			"f",
		),
	);
	figure.mark(
		limb(
			[
				[x - wide + 0.6, y + 2.4],
				[x + wide - 0.6, y + 2.4],
			],
			1.1,
			1.1,
			"K",
		),
	);
	if (view !== "up")
		figure.mark(pixels(["yy", "yY"], Math.round(x - 1 + (isSide ? 3 : 0)), Math.round(y + 1.4)));
	for (let across of isSide ? [-1, 2] : [-5.6, -1.9, 1.9, 5.6])
		figure.draw(ball(x + across, y - 4.6, 2.7, 1.9, "hH"));
}

/** The middle between two joints, where a muscle swells. */
function halfway([fromX, fromY]: Point, [toX, toY]: Point): Point {
	return [(fromX + toX) / 2, (fromY + toY) / 2];
}

/** The angle from a joint to the next, in degrees from the top. */
function angleTo([fromX, fromY]: Point, [toX, toY]: Point): number {
	return (Math.atan2(toY - fromY, toX - fromX) * 180) / Math.PI + 90;
}

/** Where a wrist is from its shoulder, and the angle of what the hand holds. */
export interface Grip {
	at: Point;
	angle: number;
}

/** What an orc does with its arms, and what it wears and holds. */
export interface OrcBuild {
	strike: Grip;
	other: Grip;
	/** When the striking arm is drawn: before the body, between the body and the head, or over all of it. */
	layer: "under" | "between" | "over";
	head: (figure: Figure, at: Point, moment: Moment) => void;
	held?: (figure: Figure, hand: Point, angle: number, moment: Moment) => void;
	/** Whether it is down on a knee, whose legs its owner draws. */
	isKneeling?: boolean;
}

/** A fist as a block: four knuckles in front and the thumb across them. */
export function drawOrcFist(figure: Figure, wrist: Point, angle: number, thumb: number): void {
	let at = (along: number, across: number): Point =>
		reach(reach(wrist, angle, along), angle + 90, across * thumb);
	figure.draw(
		flat([at(-1, -2), at(-1, 2), at(0.8, 3.4), at(3.6, 2.8), at(4, -2.4), at(1, -3)], "a"),
		flat([at(0, 1), at(0.6, 3.4), at(3.6, 2.8), at(2.6, 0)], "b"),
	);
}

/** A strong arm: a round shoulder, a narrow elbow, and a forearm inside a bracer with an iron rim. */
export function drawOrcArm(
	figure: Figure,
	from: Point,
	wrist: Point,
	side: number,
	isSide: boolean,
): void {
	let middle = halfway(from, wrist);
	let elbow: Point = isSide
		? [middle[0] - 2.4, middle[1] + 1.6]
		: [middle[0] + side * 2.6, middle[1] + 0.4];
	let angle = angleTo(elbow, wrist);
	let at = (along: number, across: number): Point =>
		reach(reach(wrist, angle, along), angle + 90, across);
	drawOrcFist(figure, wrist, angle, side);
	figure.draw(
		shaped(
			[from, halfway(from, elbow), elbow, halfway(elbow, wrist), wrist],
			[3.4, 2.9, 1.8, 2.9, 1.8],
			"abc",
		),
	);
	figure.draw(flat([at(-3.4, -3), at(-3.4, 3), at(-0.4, 2.2), at(-0.4, -2.2)], "k"));
	figure.mark(flat([at(-3.4, -3), at(-3.4, 3), at(-2.4, 2.7), at(-2.4, -2.7)], "l"));
}

/** A heavy boot with a wide top, a heel, and a cap of iron over its toes. */
export function drawOrcBoot(figure: Figure, [x, y]: Point, isSide: boolean): void {
	let [heel, toe] = isSide ? [-3, 5] : [-3.4, 3.4];
	figure.draw(
		flat(
			[
				[x - 2.8, y - 5],
				[x + 2.8, y - 5],
				[x + 2, y - 2.8],
				[x + toe - 0.6, y - 2.2],
				[x + toe, y],
				[x + heel, y],
				[x - 2, y - 2.8],
			],
			"k",
		),
		flat(
			[
				[x + heel, y - 1],
				[x + toe, y - 1],
				[x + toe, y + 0.4],
				[x + heel, y + 0.4],
			],
			"K",
		),
	);
	figure.mark(
		isSide
			? flat(
					[
						[x + 2.4, y - 2.6],
						[x + toe - 0.6, y - 2.2],
						[x + toe, y - 1],
						[x + 2.4, y - 1],
					],
					"m",
				)
			: flat(
					[
						[x - 2.4, y - 2.6],
						[x + 2.4, y - 2.6],
						[x + 3, y - 1],
						[x - 3, y - 1],
					],
					"m",
				),
	);
}

/** Its short legs, in step, with the feet apart when it strikes or staggers. */
function drawLegs(figure: Figure, [x, y]: Point, { isHurt, step, thrust, view }: Moment): void {
	let isSide = view === "side";
	for (let side of [-1, 1]) {
		let stride = step * side;
		let wide = 4 + (thrust > 0 || isHurt ? 0.8 : 0);
		let foot: Point = [
			ORC_FEET[0] + (isSide ? side * 1.6 + stride * 3.4 : side * wide),
			ORC_FEET[1] - Math.max(0, stride) * 1.6,
		];
		figure.draw(
			shaped(
				[
					[x + side * (isSide ? 0.6 : 3.4), y + 5],
					[foot[0], foot[1] - 3],
				],
				[3.2, 2],
				"K",
			),
		);
		drawOrcBoot(figure, foot, isSide);
	}
}

/** Draws an orc in a moment, its pieces in the order that they cover each other from where it is seen. */
export function drawOrcBody(figure: Figure, build: OrcBuild, moment: Moment): Figure {
	let { isHurt, isTired, sink, thrust, view } = moment;
	let isSide = view === "side";
	let turn = view === "up" ? 1 : -1;
	let push = isSide ? choose(Math.round(thrust * 2), [isHurt, -2]) : 0;
	let low = build.isKneeling ? 3 : 0;
	let middle: Point = [ORC_FEET[0] + push, ORC_FEET[1] - 10.8 + low + sink];
	let shoulder = middle[1] - 3.6;
	let arm = (side: number, { angle, at }: Grip, held?: OrcBuild["held"]): void => {
		let from: Point = [middle[0] + (isSide ? 0 : side * 7), shoulder];
		let wrist: Point = [from[0] + at[0], from[1] + at[1]];
		held?.(figure, wrist, angle, moment);
		drawOrcArm(figure, from, wrist, side, isSide);
	};
	let strike = (): void => arm(turn, build.strike, build.held);
	if (build.layer === "under") strike();
	if (isSide) arm(-turn, build.other);
	if (!build.isKneeling) drawLegs(figure, middle, moment);
	figure.draw(ball(...middle, isSide ? 6.6 : 7.8, 6.4, "def"));
	drawJerkin(figure, middle, moment);
	if (build.layer === "between") strike();
	if (!isSide) arm(-turn, build.other);
	let neck = choose(7.6, [build.isKneeling === true, 5.8], [isTired, 6]);
	let head: Point = [
		middle[0] + choose(0, [isSide && isHurt, -1], [isSide, 1]),
		shoulder - neck + (thrust > 0 && view !== "up" ? 1 : 0),
	];
	figure.head([head[0], shoulder], () => build.head(figure, head, moment));
	if (build.layer === "over") strike();
	return figure;
}

/** The colors both orcs share: their skin, their leather, their iron and their wood. */
export const ORC_COLORS = {
	a: "#b4bc94",
	b: "#74846c",
	c: "#444e50",
	h: "#6c5450",
	H: "#40303c",
	k: "#94704c",
	K: "#553a2c",
	y: "#ffd868",
	Y: "#b07830",
	l: "#dce0ec",
	m: "#8c94a8",
	M: "#505468",
	x: "#ffb838",
} as const;
