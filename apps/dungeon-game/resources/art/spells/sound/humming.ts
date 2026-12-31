/**
 * A place that resonates for a distance: rings that breathe over the floor inside a broken edge of gold. One
 * of the animations of the magic of sound.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { ball } from "../../creatures/figure";
import { animate, around, ring } from "../effect";

import { SOUND } from "./colors";
import { sparkle } from "./sparkle";

/** A place that resonates for a distance: rings that breathe over the floor inside a broken edge of gold. */
export function humming(radius: number) {
	let size = radius * 2 + 8;
	return animate(
		{ width: size, height: size, anchor: [size / 2, size / 2], frames: 12, rate: 12, loops: true },
		SOUND,
		(effect, frame) => {
			let share = frame / 12;
			effect.mark(ball(0, 0, radius, radius, "D"));
			for (let index = 0; index < 3; index++) {
				let along = (share + index / 3) % 1;
				effect.mark(ring(8 + along * (radius - 12), 2.2 - along, along > 0.7 ? "G" : "g"));
			}
			effect.mark(
				ring(radius, 2, "t", 1, 24, share / 24),
				ring(radius - 3.4, 1, "y", 1, 12, -share / 12),
			);
			for (let index = 0; index < 6; index++) {
				let [x, y] = around(index / 6 + share / 6, radius - 1);
				let shines = 0.5 + 0.5 * Math.sin((share + index / 6) * Math.PI * 2);
				effect.mark(sparkle([x, y], 2 + shines * 1.6, "w"));
			}
		},
	);
}
