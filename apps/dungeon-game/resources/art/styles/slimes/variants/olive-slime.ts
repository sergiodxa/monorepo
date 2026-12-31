/**
 * The slime of the swamp, with a leaf over it. One of the variants of the slime.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Variant } from "../slime";

import { ball } from "../../../creatures/figure";

import { dyed } from "./dyed";

/** The slime of the swamp, with a leaf over it. */
export const oliveSlime: Variant = {
	palettes: dyed(
		{ a: "#c0c878", b: "#7c8c44", c: "#444c30", p: "#88d068", q: "#3c8048", r: "#f0a0c0" },
		{ b: "#a07040" },
	),
	inside(figure, at) {
		let [x, y] = at(-0.04, 0.96);
		figure.draw(ball(x, y, 8, 2.2, "ppq"));
		figure.mark(ball(x + 3, y - 1, 1.7, 1.3, "r"));
	},
};
