/**
 * Draws the ring: a band of gold seen from a little below, open in the middle. Shared by the effects of the
 * chandeliers of the castle.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Point } from "../../../creatures/figure";
import type { Effect } from "../../../spells/effect";

import { limb } from "../../../creatures/figure";

/** Draws the ring: a band of gold seen from a little below, open in the middle. */
export function drawRing(effect: Effect, [x, y]: Point): void {
	let places = Array.from({ length: 25 }, (_, index): Point => {
		let turn = (index / 24) * Math.PI * 2;
		return [x + Math.cos(turn) * 15, y + Math.sin(turn) * 4];
	});
	effect.draw(limb(places, 1.9, 1.9, "abc"));
}
