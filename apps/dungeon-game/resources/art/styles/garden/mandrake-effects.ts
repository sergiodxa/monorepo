/**
 * What hides the Mandrake: its leaves and its flower over a little turned earth, that shiver now and then as if the
 * wind reached so deep.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Palette } from "../../sprite";
import type { StyleEffects } from "../look";

import { ball } from "../../creatures/figure";
import { animate } from "../../spells/effect";

import { drawTuft } from "./mandrake";

/** The colors of the leaves, the flower and the earth. */
const GARDEN: Palette = {
	o: "#1d1626",
	d: "#98d060",
	e: "#549840",
	f: "#2c6038",
	p: "#c890f0",
	y: "#ffe070",
	r: "#8c6850",
	R: "#5c4038",
};

/** The effects of the Mandrake. */
export const MANDRAKE_EFFECTS: StyleEffects = {
	/** The tuft by its foot, whose leaves close and open twice before they rest again. */
	"garden/mandrake-hidden": animate(
		{ width: 32, height: 26, anchor: [16, 20], frames: 16, rate: 8, loops: true },
		GARDEN,
		(effect, frame) => {
			let shiver = [0, -0.5, 0.5, -0.4, 0.3][frame] ?? 0;
			effect.draw(ball(0, 1, 8, 2.8, "rR"));
			effect.mark(ball(-4, 0.4, 1.2, 0.8, "R"), ball(5, 1.6, 1, 0.7, "r"));
			drawTuft(effect, [shiver, 0], 1 - Math.abs(shiver) * 0.14, 1 + Math.abs(shiver) * 0.1);
		},
	),
};
