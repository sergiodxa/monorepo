/**
 * The slime of the ruins, full of bubbles. One of the variants of the slime.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Variant } from "../slime";

import { ball } from "../../../creatures/figure";

import { dyed } from "./dyed";
import { isFlat } from "./is-flat";

/** The slime of the ruins, full of bubbles. */
export const blueSlime: Variant = {
	palettes: dyed({ a: "#b8e4ff", b: "#4c98e8", c: "#2850a0", p: "#f0fcff" }, { b: "#48c89c" }),
	isEmpty: true,
	inside(figure, at, moment) {
		if (isFlat(moment)) return;
		for (let [across, up, size] of [
			[-0.44, 0.3, 1.6],
			[0.1, 0.62, 2.2],
			[0.44, 0.3, 1.3],
		] as const)
			figure.mark(
				ball(...at(across, up), size, size, "p"),
				ball(...at(across + 0.04, up - 0.03), size - 0.9, size - 0.9, "b"),
			);
	},
};
