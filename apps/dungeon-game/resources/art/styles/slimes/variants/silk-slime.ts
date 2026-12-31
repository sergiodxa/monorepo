/**
 * The slime of the loom, wrapped in threads. One of the variants of the slime.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Variant } from "../slime";

import { limb } from "../../../creatures/figure";

import { dyed } from "./dyed";

/** The slime of the loom, wrapped in threads. */
export const silkSlime: Variant = {
	palettes: dyed(
		{ a: "#fffcf4", b: "#dcd4d0", c: "#8c8094", p: "#ffffff", q: "#a094ac" },
		{ b: "#c0a0e8" },
	),
	isEmpty: true,
	inside(figure, at) {
		for (let [from, to] of [
			[0.2, 0.6],
			[0.44, 0.84],
			[0.7, 0.3],
			[0.5, 0.08],
		] as const)
			figure.mark(
				limb([at(-0.84, from), at(0, (from + to) / 2 - 0.08), at(0.84, to)], 0.7, 0.7, "q"),
			);
	},
};
