/**
 * What the orcs of the mine share: a stout body on short legs, a heavy jaw with two small tusks, a braid down the
 * back, and the colors of their skin and their leather. Each one brings its own headgear and its arms.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Biped } from "../../creatures/biped";
import type { Moment } from "../../creatures/creature";
import type { Figure, Point } from "../../creatures/figure";

import { ball, choose, flat, limb, pixels } from "../../creatures/figure";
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
				[x + wide, y + 7.6],
				[x + 2, y + 6.4],
				[x - 2, y + 6.4],
				[x - wide, y + 7.6],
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

/** The measures of an orc, without a head or anything in its hands. */
export const ORC_BODY = {
	x: ORC_FEET[0],
	feet: ORC_FEET[1],
	leg: { length: 5.4, width: 2.5, apart: 3.7, tones: "kK", foot: "KK" },
	torso: { width: 7.8, height: 6.4, tones: "def" },
	arm: { length: 7.6, width: 2.3, tones: "abc", hand: "ab" },
	neck: 7.6,
	clothes: drawJerkin,
} as const satisfies Partial<Biped>;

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
