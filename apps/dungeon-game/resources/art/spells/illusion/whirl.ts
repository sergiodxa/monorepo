/**
 * Arms that turn around a middle, wider further out and gone at the edge. Shared by the animations of the
 * magic of illusion.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Shape } from "../../creatures/figure";

/** Arms that turn around a middle, wider further out and gone at the edge. */
export function whirl(
	radius: number,
	arms: number,
	turn: number,
	keys: readonly [string, string],
): Shape {
	return (x, y) => {
		let far = Math.hypot(x, y) / radius;
		if (far > 1 || far < 0.06) return null;
		let along = (Math.atan2(y, x) / (Math.PI * 2)) * arms + far * 1.7 - turn;
		let share = ((along % 1) + 1) % 1;
		if (share < 0.16) return keys[0];
		return share < 0.42 ? keys[1] : null;
	};
}
