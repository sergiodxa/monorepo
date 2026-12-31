/**
 * A funnel that stands on its foot, its rings turning one over another. Shared by the animations of the magic
 * of wind.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Shape } from "../../creatures/figure";

import { ring } from "../effect";

/** The same shape with its middle somewhere else. */
function moved(shape: Shape, across: number, down: number): Shape {
	return (x, y) => shape(x - across, y - down);
}

/** A funnel that stands on its foot, its rings turning one over another. */
export function funnel(tall: number, wide: number, spin: number): Shape[] {
	let levels = Math.round(tall / 3.4);
	return Array.from({ length: levels }, (_, level) => {
		let share = level / (levels - 1);
		let half = 2.4 + wide * share ** 1.3;
		let sway = Math.sin((share * 1.4 + spin) * Math.PI * 2) * 1.8 * share;
		let up = -level * 3.4;
		return [
			moved(ring(half, half, "g", 0.36), sway, up),
			moved(ring(half, 1.7, "j", 0.36, 2, spin + level * 0.17), sway, up),
			moved(ring(half, 0.9, "w", 0.36, 2, spin + level * 0.17 + 0.08), sway, up),
		];
	}).flat();
}
