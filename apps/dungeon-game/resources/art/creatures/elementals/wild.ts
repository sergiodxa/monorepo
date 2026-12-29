/**
 * The sign of the beings of an element that nobody calls: horns of dark rock over the head, hot eyes, and a hollow in the
 * chest where the ones a character calls have their light. It tells a foe from an ally of the same kind at a glance.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Moment } from "../creature";
import type { Figure, Point, Shape } from "../figure";

import { ball, choose, curve, pixels, shaped } from "../figure";

/** The colors of the sign every wild elemental carries, which stay in all its coats. */
export const WILD_SIGN = {
	h: "#4a3c50",
	H: "#281c34",
	n: "#4c2048",
	N: "#12081c",
	v: "#c02040",
	V: "#ff7058",
	x: "#ff5040",
} as const;

/** The two short horns of dark rock that tell a wild elemental from one a spell calls. */
export function drawHorns(
	figure: Figure,
	[x, y]: Point,
	apart: number,
	view: Moment["view"],
): void {
	let horn = (root: Point, across: number): Shape =>
		shaped(
			curve([root, [root[0] + across, root[1] - 3], [root[0] + across * 0.7, root[1] - 8]]),
			[2.4, 2.4, 2.3, 2.2, 2, 1.7, 1.3, 0.8, 0.3],
			"hH",
		);
	if (view === "side") {
		figure.draw(horn([x + apart * 0.8, y + 0.4], 2));
		figure.draw(horn([x - apart * 0.6, y], -4));
		return;
	}
	for (let side of [-1, 1]) figure.draw(horn([x + side * apart, y], side * 4));
}

/** The hollow in its chest, whose glint grows with the blow it prepares. */
export function drawHollow(figure: Figure, [x, y]: Point, wide: number, { thrust }: Moment): void {
	let glint = 1.3 + Math.abs(thrust) * 0.9;
	figure.mark(
		ball(x, y, wide + 1, wide * 1.1 + 1, "n"),
		ball(x + 0.3, y + 0.4, wide, wide * 1.1, "N"),
		ball(x, y + 0.6, glint, glint * 1.2, "v"),
		pixels(["V"], Math.floor(x - 0.4), Math.floor(y)),
	);
}

/** Its hot eyes: wider as it opens for a blow, shut tight when it is hurt and down to a line when it is worn. */
export function drawGaze(
	figure: Figure,
	[x, y]: Point,
	{ isHurt, isTired, thrust, view }: Moment,
): void {
	let left = choose(
		["xx.", ".xx"],
		[isHurt, ["x.", ".x", "x."]],
		[isTired, ["vvv"]],
		[thrust < 0, ["xx..", "xwxx", ".xxx"]],
	);
	let right = left.map((row) => Array.from(row).reverse().join(""));
	let wide = left[0]!.length;
	let [middle, top] = [Math.round(x), Math.round(y) - (thrust < 0 ? 1 : 0)];
	if (view === "side") {
		figure.mark(pixels(right, middle, top));
		return;
	}
	figure.mark(pixels(left, middle - 1 - wide, top), pixels(right, middle + 1, top));
}
