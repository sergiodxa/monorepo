/**
 * The slime of the rivers of lava, whose cracks cool down. One of the variants of the slime.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Variant } from "../slime";

import { limb } from "../../../creatures/figure";

import { dyed } from "./dyed";

/** The slime of the rivers of lava, whose cracks cool down. */
export const lavaSlime: Variant = {
	palettes: dyed(
		{ a: "#6c6474", b: "#3c3444", c: "#241c2c", p: "#ffe070", q: "#ff7030" },
		{ b: "#54406c", q: "#60c0ff" },
	),
	isEmpty: true,
	inside(figure, at, { isBare }) {
		let [edge, core] = isBare ? ["c", "c"] : ["q", "p"];
		for (let line of [
			[at(-0.8, 0.3), at(-0.3, 0.5), at(-0.1, 0.24), at(0.4, 0.4), at(0.8, 0.2)],
			[at(-0.3, 0.5), at(-0.12, 0.86)],
			[at(0.4, 0.4), at(0.36, 0.8)],
		])
			figure.mark(limb(line, 1.2, 1.2, edge), limb(line, 0.5, 0.5, core));
	},
};
