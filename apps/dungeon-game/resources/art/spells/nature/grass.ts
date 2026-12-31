/**
 * Blades of grass that grow in a circle and bend back. Shared by the animations of the magic of nature.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Effect } from "../effect";

import { limb } from "../../creatures/figure";
import { around, scatter } from "../effect";

/** Blades of grass that grow in a circle and bend back. */
export function grass(effect: Effect, wide: number, grown: number): void {
	for (let blade = 0; blade < 11; blade++) {
		let [x, y] = around(blade / 11 + 0.03, wide, 0.45);
		let tall = (3 + scatter(blade, 3) * 4) * grown;
		if (tall < 0.8) continue;
		let lean = (scatter(blade, 5) - 0.5) * 4;
		effect.mark(
			limb(
				[
					[x, y],
					[x + lean * 0.4, y - tall * 0.6],
					[x + lean, y - tall],
				],
				0.9,
				0.3,
				blade % 2 === 0 ? "j" : "J",
			),
		);
	}
}
