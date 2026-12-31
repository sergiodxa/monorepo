/**
 * The slime of the aerie, with a wing at each side. One of the variants of the slime.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Variant } from "../slime";

import { limb } from "../../../creatures/figure";

import { dyed } from "./dyed";

/** The slime of the aerie, with a wing at each side. */
export const skySlime: Variant = {
	palettes: dyed(
		{ a: "#e4fcff", b: "#90d4f8", c: "#4c80c0", p: "#ffffff", q: "#b8cce8" },
		{ b: "#f8c070" },
	),
	behind: (figure, at) => {
		for (let side of [-1, 1]) {
			let [x, y] = at(side * 0.84, 0.6);
			figure.draw(
				limb(
					[
						[x, y],
						[x + side * 6, y - 5],
					],
					2.6,
					1,
					"ppq",
				),
				limb(
					[
						[x, y + 3],
						[x + side * 5, y],
					],
					2,
					0.8,
					"pq",
				),
			);
		}
	},
};
