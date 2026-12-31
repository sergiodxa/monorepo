/**
 * The slime of the bronze floors, riveted as a plate. One of the variants of the slime.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Variant } from "../slime";

import { ball, limb } from "../../../creatures/figure";

import { dyed } from "./dyed";

/** The slime of the bronze floors, riveted as a plate. */
export const bronzeSlime: Variant = {
	palettes: dyed(
		{ a: "#ffe0a0", b: "#cc8c3c", c: "#7c4c28", p: "#fff4c8", q: "#50a090" },
		{ b: "#a8b0c0" },
	),
	isEmpty: true,
	inside(figure, at) {
		figure.mark(
			limb([at(-0.8, 0.5), at(0.8, 0.5)], 0.6, 0.6, "c"),
			limb([at(0, 0.1), at(0, 0.5)], 0.6, 0.6, "c"),
		);
		for (let [across, up] of [
			[-0.6, 0.62],
			[0, 0.66],
			[0.6, 0.62],
			[-0.6, 0.3],
			[0.6, 0.3],
		] as const)
			figure.mark(ball(...at(across, up), 1, 1, "p"));
		figure.mark(ball(...at(-0.3, 0.22), 1.8, 1, "q"));
	},
};
