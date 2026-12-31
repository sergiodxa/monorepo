/**
 * The slime of the fortress, under a helmet it may lose. One of the variants of the slime.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Variant } from "../slime";

import { flat, limb } from "../../../creatures/figure";

import { drawDome } from "./draw-dome";
import { dyed } from "./dyed";

/** The slime of the fortress, under a helmet it may lose. */
export const rustSlime: Variant = {
	palettes: dyed(
		{ a: "#e8a880", b: "#b4603c", c: "#6c3430", p: "#d8dce8", q: "#9094a8", r: "#585c74" },
		{ b: "#6c9c50" },
	),
	inside(figure, at, { isBare }) {
		if (isBare) return;
		drawDome(figure, at, { wide: 10, tall: 8, tones: "pqr" });
		let [x, y] = at(0, 0.84);
		figure.mark(
			limb(
				[
					[x - 9, y],
					[x + 9, y],
				],
				0.9,
				0.9,
				"r",
			),
			limb(
				[
					[x, y],
					[x, y - 7],
				],
				1,
				1,
				"p",
			),
		);
		figure.draw(
			flat(
				[
					[x - 1.6, y - 6.4],
					[x, y - 11],
					[x + 1.6, y - 6.4],
				],
				"p",
			),
		);
	},
};
