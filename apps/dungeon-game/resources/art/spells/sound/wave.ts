/**
 * An arc that travels to the right, as a slice of a ring, thinner to its ends. Shared by the animations of the
 * magic of sound.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Shape } from "../../creatures/figure";

/** An arc that travels to the right, as a slice of a ring, thinner to its ends. */
export function wave(ahead: number, tall: number, width: number, key: string): Shape {
	return (x, y) => {
		if (Math.abs(y) > tall) return null;
		let share = y / tall;
		let edge = ahead - share * share * tall * 0.62;
		let thick = width * (1 - share * share * 0.75);
		return x <= edge && x >= edge - thick ? key : null;
	};
}
