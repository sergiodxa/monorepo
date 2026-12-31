/**
 * A long shadow that turns under the water, with bubbles and rings over it. One of the signs that give away
 * who hides.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Point } from "../../creatures/figure";
import type { Palette } from "../../sprite";

import { ball, curve, limb } from "../../creatures/figure";
import { animate, ring } from "../effect";

/** The colors of the water and what moves under it. */
const WATER: Palette = {
	o: "#1c3c60",
	w: "#f0fcff",
	u: "#b8ecffc0",
	v: "#78c8e8a0",
	s: "#10284890",
	S: "#10284858",
};

/** A long shadow that turns under the water, with bubbles and rings over it. */
export const eel = animate(
	{ width: 40, height: 26, anchor: [20, 14], frames: 8, rate: 5, loops: true },
	WATER,
	(effect, frame) => {
		let turn = (frame / 8) * Math.PI * 2;
		let spine = Array.from({ length: 6 }, (_, index): Point => {
			let along = index / 5;
			return [-13 + along * 26, Math.sin(turn + along * 5) * 3.2];
		});
		effect.mark(limb(curve(spine), 2, 4.4, "S"), limb(curve(spine), 1, 3, "s"));
		let grown = 4 + (frame % 4) * 2.4;
		effect.mark(
			ring(grown, 0.8, frame % 4 < 2 ? "u" : "v", 0.5),
			ring(Math.max(1, grown - 4), 0.8, "v", 0.5),
		);
		for (let index = 0; index < 3; index++) {
			let share = (frame / 8 + index * 0.36) % 1;
			let x = 4 + index * 3.4;
			if (share < 0.75) effect.draw(ball(x, -share * 5, 0.8 + share * 1.3, 0.8 + share * 1.3, "u"));
			else effect.mark(ball(x - 2, -5, 0.5, 0.5, "w"), ball(x + 2, -5, 0.5, 0.5, "w"));
		}
	},
);
