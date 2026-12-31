/**
 * The slime of the marsh, under the cap of a mushroom. One of the variants of the slime.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Variant } from "../slime";

import { ball } from "../../../creatures/figure";

import { drawDome } from "./draw-dome";
import { dyed } from "./dyed";

/** The slime of the marsh, under the cap of a mushroom. */
export const orangeSlime: Variant = {
	palettes: dyed(
		{ a: "#ffd090", b: "#f09040", c: "#a04c28", p: "#fff0d8", q: "#d04838", r: "#8c2838" },
		{ b: "#70c0a0" },
	),
	inside(figure, at) {
		drawDome(figure, at, { wide: 11, tall: 6, tones: "qqr" });
		for (let across of [-0.5, 0, 0.5]) figure.mark(ball(...at(across, 1.02), 1.5, 1.1, "p"));
	},
};
