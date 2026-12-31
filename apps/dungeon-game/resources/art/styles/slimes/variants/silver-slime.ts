/**
 * The slime of the lair, covered in scales with a row of spikes. One of the variants of the slime.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Variant } from "../slime";

import { flat, limb } from "../../../creatures/figure";

import { dyed } from "./dyed";
import { isFlat } from "./is-flat";

/** The slime of the lair, covered in scales with a row of spikes. */
export const silverSlime: Variant = {
	palettes: dyed({ a: "#f0f4fc", b: "#a4acc0", c: "#5c6480" }, { b: "#b08860" }),
	isEmpty: true,
	behind(figure, at) {
		for (let across of [-0.8, -0.5, -0.16, 0.2, 0.52, 0.8]) {
			let [x, y] = at(across, 1 - across * across * 0.6);
			figure.draw(
				flat(
					[
						[x - 2.6, y + 3],
						[x + across * 5, y - 4.4],
						[x + 2.6, y + 3],
					],
					"b",
				),
			);
		}
	},
	inside(figure, at, moment) {
		if (isFlat(moment)) return;
		for (let [across, up] of [
			[-0.4, 0.5],
			[0.06, 0.34],
			[0.44, 0.56],
			[0.0, 0.7],
		] as const)
			figure.mark(
				limb([at(across - 0.12, up), at(across, up - 0.1), at(across + 0.12, up)], 0.6, 0.6, "c"),
			);
	},
};
