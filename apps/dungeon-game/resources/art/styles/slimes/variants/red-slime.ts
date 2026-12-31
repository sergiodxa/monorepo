/**
 * The slime of the forge, with flames over it. One of the variants of the slime.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Variant } from "../slime";

import { flat } from "../../../creatures/figure";

import { dyed } from "./dyed";

/** The slime of the forge, with flames over it. */
export const redSlime: Variant = {
	palettes: dyed(
		{ a: "#ffc890", b: "#f05838", c: "#982030", p: "#fff0a0", q: "#ffa830" },
		{ b: "#50a0e0" },
	),
	behind(figure, at, { frame }) {
		for (let [across, high] of [
			[-0.5, 6],
			[0.04, 10],
			[0.52, 6.4],
		] as const) {
			let [x, y] = at(across, 0.86);
			let up = high + ((frame + (across > 0 ? 1 : 0)) % 2) * 1.6;
			figure.draw(
				flat(
					[
						[x - 3, y + 2],
						[x + 0.6, y - up],
						[x + 3, y + 2],
					],
					"q",
				),
			);
			figure.mark(
				flat(
					[
						[x - 1.2, y + 2],
						[x + 0.4, y - up * 0.5],
						[x + 1.4, y + 2],
					],
					"p",
				),
			);
		}
	},
};
