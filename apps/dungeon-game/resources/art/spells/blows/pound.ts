/**
 * A ring of dust that opens over broken floor. Shared by the marks a blow leaves on the floor.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Shape } from "../../creatures/figure";
import type { Effect } from "../effect";

import { ball, limb } from "../../creatures/figure";
import { around, rays, ring, scatter } from "../effect";

import { BLOW } from "./blow";
import { BLOW_RADIUS } from "./blow-radius";
import { debris } from "./debris";

/** Cracks from the middle of a blow outwards. */
function cracks(count: number, far: number, key: string): Shape[] {
	return Array.from({ length: count }, (_, index) => {
		let turn = index / count + scatter(index, 5) * 0.08;
		let bend = around(turn + 0.03, far * 0.55);
		return limb([around(turn, far * 0.12), bend, around(turn - 0.02, far)], 1, 0.4, key);
	});
}

/** A ring of dust that opens over broken floor. */
export function pound(effect: Effect, frame: number, count: number): void {
	let share = frame / (BLOW.frames - 1);
	if (frame < 4) effect.mark(...cracks(9, BLOW_RADIUS * Math.min(1, 0.6 + share), "c"));
	if (frame === 0) effect.mark(ball(0, 0, 9, 7, "w"), ...rays(8, 9, 16, 1.4, "w"));
	else
		effect.mark(
			ring(BLOW_RADIUS * (0.5 + share * 0.5), 3.6 - share * 2.6, share < 0.7 ? "d" : "D", 1),
		);
	if (frame > 0) effect.draw(...debris(count, share, "abc"));
}
