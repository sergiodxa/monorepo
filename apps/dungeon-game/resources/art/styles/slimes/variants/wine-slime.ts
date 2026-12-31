/**
 * The slime of wine, with a gem inside. One of the variants of the slime.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Variant } from "../slime";

import { flat } from "../../../creatures/figure";

import { dyed } from "./dyed";
import { isFlat } from "./is-flat";

/** The slime of wine, with a gem inside. */
export const wineSlime: Variant = {
	palettes: dyed({ a: "#e87890", b: "#902848", c: "#501838", p: "#f8d068" }, { b: "#385890" }),
	isEmpty: true,
	inside(figure, at, moment) {
		if (isFlat(moment)) return;
		let [x, y] = at(0.1, 0.44);
		figure.mark(
			flat(
				[
					[x - 3.4, y],
					[x, y - 4.6],
					[x + 3.4, y],
					[x, y + 4.6],
				],
				"p",
			),
			flat(
				[
					[x - 1.8, y],
					[x, y - 2.6],
					[x + 1.8, y],
					[x, y + 2.6],
				],
				"a",
			),
		);
	},
};
