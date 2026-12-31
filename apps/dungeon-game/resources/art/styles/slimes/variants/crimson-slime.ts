/**
 * The slime of the gate, with two horns. One of the variants of the slime.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Figure } from "../../../creatures/figure";
import type { Variant, Within } from "../slime";

import { flat } from "../../../creatures/figure";

import { dyed } from "./dyed";

/** Draws two points of the same thing at both sides of the top. */
function drawPair(
	figure: Figure,
	at: Within,
	points: { wide: number; high: number; key: string },
): void {
	for (let side of [-1, 1]) {
		let [x, y] = at(side * 0.5, 0.8);
		figure.draw(
			flat(
				[
					[x - points.wide, y + 3],
					[x + side * 4, y - points.high],
					[x + points.wide, y + 3],
				],
				points.key,
			),
		);
	}
}

/** The slime of the gate, with two horns. */
export const crimsonSlime: Variant = {
	palettes: dyed(
		{ a: "#ff9890", b: "#c82848", c: "#701838", p: "#fff0d8", q: "#d0b090" },
		{ b: "#8038b0" },
	),
	behind: (figure, at) => drawPair(figure, at, { wide: 2.8, high: 8, key: "p" }),
};
