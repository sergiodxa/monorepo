/**
 * A piece of a chain to the right from its left end: a link from its front and one from its edge. One of the
 * animations of the magic of metal.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Point, Shape } from "../../creatures/figure";

import { ball, limb } from "../../creatures/figure";
import { animate } from "../effect";

import { METAL } from "./colors";

/** The length of a piece of chain, in units, which is two links: it repeats after it. */
export const CHAIN_PIECE = 14;

/** A closed link seen from its front, around a place. */
function link([x, y]: Point, long: number, tall: number): Shape[] {
	let inside = (column: number, row: number): boolean =>
		((column - x) / (long - 1.7)) ** 2 + ((row - y) / (tall - 1.7)) ** 2 < 1;
	let outer = ball(x, y, long, tall, "smM");
	return [(column, row) => (inside(column, row) ? null : outer(column, row))];
}

/** A piece of a chain to the right from its left end: a link from its front and one from its edge. */
export const links = animate(
	{ width: CHAIN_PIECE + 4, height: 12, anchor: [2, 6], frames: 2, rate: 14, loops: true },
	METAL,
	(effect, frame) => {
		let shake = frame === 0 ? 0.3 : -0.3;
		effect.draw(...link([3.5, shake], 5, 3.4));
		effect.draw(
			limb(
				[
					[7, -shake],
					[14, -shake],
				],
				1.5,
				1.5,
				"smM",
			),
		);
		effect.mark(
			limb(
				[
					[8, -shake - 0.7],
					[12, -shake - 0.7],
				],
				0.4,
				0.4,
				"w",
			),
		);
	},
);
