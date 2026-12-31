/**
 * The pollen around a slime, drawn for a reach of thirty units: grains that turn slowly as they fall. One of
 * the effects of the Garden.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Palette } from "../../../sprite";

import { ball } from "../../../creatures/figure";
import { animate, around, scatter } from "../../../spells/effect";

/** The colors of the pollen. */
const POLLEN: Palette = { y: "#ffe070", w: "#fff8c8", p: "#ffb0d0" };

/** The pollen around a slime, drawn for a reach of thirty units: grains that turn slowly as they fall. */
export const pollen = animate(
	{ width: 72, height: 60, anchor: [36, 36], frames: 6, rate: 6, loops: true },
	POLLEN,
	(effect, frame) => {
		for (let index = 0; index < 30; index++) {
			let far = 8 + scatter(index, 1) * 22;
			let [x, y] = around(scatter(index, 2) + frame * 0.012, far, 0.72);
			let lift = scatter(index, 3) * 12 - frame * 0.5;
			let size = 0.8 + scatter(index, 4) * 0.9;
			effect.mark(ball(x, y - lift, size, size, "yywp"[index % 4]!));
		}
	},
);
