/**
 * What the portraits share: how a person is drawn from the chest up, and the pieces every one of them uses.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Grid, Palette } from "../../sprite";
import type { Figure, Point, Shape } from "../figure";

import { flip } from "../../sprite";
import { ball, curve, limb, pixels } from "../figure";

/** What a face is doing. */
export type Expression = "rest" | "speaks" | "blinks";

/** How a person is drawn from the chest up. */
export interface Sitter {
	palette: Palette;
	/** Draws behind the head: long hair, a cape. */
	back?: (figure: Figure) => void;
	/** Draws the shoulders and what covers them. */
	clothes: (figure: Figure) => void;
	/** Draws over the face: hair, a hat, a beard. */
	front: (figure: Figure, expression: Expression) => void;
	/** The brow over the left eye, which gives the face its mood. */
	brow: Grid;
	/** The left eye open, for one who looks at others in their own way. */
	eye?: Grid;
	/** The mouth at rest, for one who smiles. */
	mouth?: Grid;
}

/** The middle of the head. */
export const HEAD: Point = [24, 21];

/** Shoulders and a chest in the light, the middle and the shade of a color. */
export function shoulders(wide: number, tones: string): Shape[] {
	let [x] = HEAD;
	return [
		limb(
			curve([
				[x - wide, 48],
				[x - wide + 3, 40],
				[x, 37.5],
				[x + wide - 3, 40],
				[x + wide, 48],
			]),
			5,
			5,
			tones,
		),
		ball(x, 48, wide, 10, tones),
	];
}

/** Locks of hair from the top of the head to their tips. */
export function locks(
	places: ReadonlyArray<readonly [from: Point, to: Point, wide: number]>,
	tones: string,
): Shape[] {
	return places.map(([from, to, wide]) => limb([from, to], wide, 0.6, tones));
}

/** The hair on the top of a head, short enough to leave the forehead free. */
export function crown(low: number, tones: string): Shape {
	let hair = ball(HEAD[0], HEAD[1] - 2, 12.8, 12, tones);
	return (x, y) => (y < low + Math.abs(x - HEAD[0]) * 0.32 ? hair(x, y) : null);
}

/** Draws a pair of pieces, the left one as given and the right one mirrored. */
export function pair(figure: Figure, grid: Grid, apart: number, y: number): void {
	let width = grid[0]!.length;
	figure.mark(pixels(grid, HEAD[0] - apart - width, y), pixels(flip(grid), HEAD[0] + apart, y));
}
