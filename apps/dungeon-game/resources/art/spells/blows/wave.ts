/**
 * A crest that rises over the mark and breaks, one after another for a wave that rolls. One of the marks a
 * blow leaves on the floor.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Palette } from "../../sprite";

import { ball } from "../../creatures/figure";
import { animate, patch, ring } from "../effect";

import { BLOW } from "./blow";
import { BLOW_RADIUS } from "./blow-radius";
import { debris } from "./debris";

/** The colors of water that breaks. */
const WATER: Palette = {
	o: "#123454",
	w: "#f0fcff",
	a: "#a4e4f8",
	b: "#58b0e0",
	c: "#2c74b0",
	d: "#48a0d890",
	D: "#48a0d850",
};

/** A crest that rises over the mark and breaks, one after another for a wave that rolls. */
export const wave = animate(BLOW, WATER, (effect, frame) => {
	let share = frame / (BLOW.frames - 1);
	let up = [0.7, 1, 0.75, 0.35, 0.1][frame]!;
	effect.mark(patch(BLOW_RADIUS * (0.75 + share * 0.25), frame < 3 ? "d" : "D", "D"));
	if (frame < 4)
		effect.draw(
			...[-12, -6, 6, 12, 0].map((x) => {
				let tall = (13 - Math.abs(x) * 0.5) * up;
				return ball(x, 3 - tall, 6.4, tall + 2, "abc");
			}),
		);
	if (frame < 3)
		effect.mark(
			...[-12, -6, 0, 6, 12].map((x) =>
				ball(x + frame, 2 - (25 - Math.abs(x)) * up, 3.4, 2.2, "w"),
			),
		);
	effect.mark(ring(BLOW_RADIUS * (0.7 + share * 0.3), 1.6 - share, "w", 0.9, 9, share));
	if (frame > 0) effect.mark(...debris(9, share, "wab"));
});
