/**
 * The slime of the serpents, with the stripes of one. One of the variants of the slime.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Variant } from "../slime";

import { limb } from "../../../creatures/figure";

import { dyed } from "./dyed";

/** The slime of the serpents, with the stripes of one. */
export const stripedSlime: Variant = {
	palettes: dyed({ a: "#f0f090", b: "#a8c840", c: "#587030", p: "#30503c" }, { b: "#e08850" }),
	isEmpty: true,
	inside(figure, at) {
		for (let across of [-0.6, -0.14, 0.32])
			figure.mark(
				limb([at(across, 0.12), at(across + 0.16, 0.48), at(across + 0.06, 0.8)], 1.3, 0.7, "p"),
			);
	},
};
