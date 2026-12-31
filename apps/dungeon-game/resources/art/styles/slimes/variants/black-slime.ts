/**
 * The slime of the abyss, dark as the sky, with its stars inside. One of the variants of the slime.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Variant } from "../slime";

import { ball } from "../../../creatures/figure";

import { dyed } from "./dyed";
import { isFlat } from "./is-flat";

/** The slime of the abyss, dark as the sky, with its stars inside. */
export const blackSlime: Variant = {
	palettes: dyed(
		{ a: "#5c4c80", b: "#1c1430", c: "#100818", p: "#d0a0ff", w: "#a088d0" },
		{ b: "#301430" },
	),
	isEmpty: true,
	inside(figure, at, moment) {
		if (isFlat(moment)) return;
		for (let [across, up, size] of [
			[-0.4, 0.3, 0.8],
			[0.1, 0.5, 1.2],
			[0.5, 0.26, 0.8],
			[0.3, 0.74, 0.7],
			[-0.16, 0.7, 0.6],
		] as const)
			figure.mark(ball(...at(across, up), size, size, "p"));
	},
};
