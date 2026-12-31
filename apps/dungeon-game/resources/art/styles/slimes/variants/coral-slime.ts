/**
 * The slime of the reef, with corals inside. One of the variants of the slime.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Variant } from "../slime";

import { ball } from "../../../creatures/figure";

import { dyed } from "./dyed";
import { isFlat } from "./is-flat";

/** The slime of the reef, with corals inside. */
export const coralSlime: Variant = {
	palettes: dyed({ a: "#ffd4c4", b: "#f88070", c: "#a43c58" }, { b: "#a080f0" }),
	isEmpty: true,
	inside(figure, at, moment) {
		if (isFlat(moment)) return;
		for (let [across, up] of [
			[-0.44, 0.32],
			[0.02, 0.64],
			[0.46, 0.32],
		] as const)
			figure.mark(
				ball(...at(across, up), 2.5, 2.1, "c"),
				ball(...at(across - 0.05, up + 0.05), 0.8, 0.8, "a"),
			);
	},
};
