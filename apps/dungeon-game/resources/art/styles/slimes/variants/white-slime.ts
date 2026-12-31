/**
 * The slime of the frozen floors, with ice over it. One of the variants of the slime.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Variant } from "../slime";

import { flat } from "../../../creatures/figure";

import { dyed } from "./dyed";

/** The slime of the frozen floors, with ice over it. */
export const whiteSlime: Variant = {
	palettes: dyed(
		{ a: "#ffffff", b: "#d4e8fc", c: "#88a8d8", p: "#a8e0ff", q: "#5c98d8" },
		{ b: "#e8c8f8" },
	),
	behind(figure, at) {
		for (let [across, high] of [
			[-0.44, 5],
			[0, 8],
			[0.42, 5.6],
		] as const) {
			let [x, y] = at(across, 0.9);
			figure.draw(
				flat(
					[
						[x - 2.2, y + 2],
						[x, y - high],
						[x + 2.2, y + 2],
					],
					"p",
				),
			);
		}
	},
};
