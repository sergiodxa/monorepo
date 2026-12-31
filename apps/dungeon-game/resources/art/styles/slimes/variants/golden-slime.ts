/**
 * The golden slime, which shines like a coin. One of the variants of the slime.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Variant } from "../slime";

import { ball, limb } from "../../../creatures/figure";

import { dyed } from "./dyed";
import { isFlat } from "./is-flat";

/** The golden slime, which shines like a coin. */
export const goldenSlime: Variant = {
	palettes: dyed({ a: "#fffcd0", b: "#ffd848", c: "#d08818", z: "#fffef0" }, {}),
	isEmpty: true,
	inside(figure, at, moment) {
		if (!isFlat(moment))
			figure.mark(
				limb([at(-0.5, 0.2), at(0.02, 0.72)], 1.5, 1.5, "a"),
				limb([at(-0.18, 0.18), at(0.24, 0.6)], 0.7, 0.7, "a"),
			);
		let [x, y] = at(0.5, moment.frame % 2 === 0 ? 0.76 : 0.66);
		figure.mark(ball(x, y, 0.7, 2.2, "z"), ball(x, y, 2.2, 0.7, "z"));
	},
};
