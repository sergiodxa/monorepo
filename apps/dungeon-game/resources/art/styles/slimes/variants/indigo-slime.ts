/**
 * The slime of indigo, with a hat over it. One of the variants of the slime.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Variant } from "../slime";

import { flat, limb } from "../../../creatures/figure";

import { dyed } from "./dyed";

/** The slime of indigo, with a hat over it. */
export const indigoSlime: Variant = {
	palettes: dyed(
		{ a: "#8c9cf0", b: "#3c4498", c: "#20245c", p: "#fff0c8", q: "#d0a870" },
		{ b: "#983c50" },
	),
	behind(figure, at) {
		let [x, y] = at(0.06, 0.86);
		figure.draw(
			flat(
				[
					[x - 6, y + 4],
					[x + 2, y - 9],
					[x + 6, y + 4],
				],
				"p",
			),
		);
		figure.mark(
			limb(
				[
					[x - 3.6, y - 0.4],
					[x + 4, y - 1.8],
				],
				0.6,
				0.6,
				"q",
			),
		);
	},
};
