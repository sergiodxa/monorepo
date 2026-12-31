/**
 * The wake behind a swell: streaks of foam on the floor. Shared by the animations of the magic of water.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Point } from "../../creatures/figure";
import type { Effect } from "../effect";

import { ball } from "../../creatures/figure";

/** The wake behind a swell: streaks of foam on the floor. */
export function wake(effect: Effect, frame: number, way: Point): void {
	for (let index = 0; index < 5; index++) {
		let along = 8 + ((frame * 3 + index * 5) % 12);
		let across = (index - 2) * 4.4;
		let at: Point = [-way[0] * along + way[1] * across, -way[1] * along * 0.8 + way[0] * across];
		effect.mark(ball(at[0], at[1], 3 - along * 0.1, 1.2, index % 2 === 0 ? "h" : "g"));
	}
}
