/**
 * Threads from the middle and the rings that join them. Shared by the marks a blow leaves on the floor.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Effect } from "../effect";

import { ball, limb } from "../../creatures/figure";
import { around } from "../effect";

/** Threads from the middle and the rings that join them. */
export function drawWeb(effect: Effect, far: number, key: string): void {
	let spokes = Array.from({ length: 8 }, (_, index) => index / 8 + 0.04);
	effect.mark(ball(0, 0, far * 0.96, far * 0.96, "d"));
	for (let turn of spokes) effect.mark(limb([[0, 0], around(turn, far)], 0.5, 0.5, key));
	for (let share of [0.35, 0.65, 0.92]) {
		for (let turn of spokes) {
			let sag = around(turn + 1 / 16, far * share * 0.84);
			effect.mark(
				limb([around(turn, far * share), sag, around(turn + 1 / 8, far * share)], 0.4, 0.4, key),
			);
		}
	}
}
