/**
 * A column that comes down on the mark and opens over the floor in rays. One of the marks a blow leaves on the
 * floor.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Palette } from "../../sprite";

import { ball, limb } from "../../creatures/figure";
import { animate, rays, ring } from "../effect";

import { BLOW } from "./blow";
import { BLOW_RADIUS } from "./blow-radius";

/** The colors of light that comes down. */
const DAYLIGHT: Palette = {
	o: "#a06820",
	w: "#ffffff",
	a: "#fff4c8",
	b: "#ffe08c",
	c: "#f0b850",
	d: "#ffe9a080",
	D: "#ffe9a040",
	l: "#fff8dc78",
};

/** A column that comes down on the mark and opens over the floor in rays. */
export const beam = animate(BLOW, DAYLIGHT, (effect, frame) => {
	let share = frame / (BLOW.frames - 1);
	effect.mark(ball(0, 0, BLOW_RADIUS * 0.95, BLOW_RADIUS * 0.9, frame < 2 ? "d" : "D"));
	if (frame < 4) {
		effect.mark(...rays(10, 6 + frame * 3, 15 + frame, 1.6 - share, frame < 2 ? "w" : "b"));
		let half = [10, 7, 4, 1.6][frame]!;
		effect.mark(limb([[0, -28] as const, [0, 0] as const], half, half, "d"));
		effect.mark(limb([[0, -28] as const, [0, 0] as const], half * 0.55, half * 0.55, "l"));
	}
	effect.mark(ring(BLOW_RADIUS * (0.6 + share * 0.38), 2.8 - share * 2, "b", 1));
});
