/**
 * A light of four points, as those a mirror throws. Shared by the animations of the magic of illusion.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Shape } from "../../creatures/figure";

/** A light of four points, as those a mirror throws. */
export function glint(x: number, y: number, size: number, key: string): Shape {
	return (across, down) => {
		let [dx, dy] = [Math.abs(across - x), Math.abs(down - y)];
		return Math.sqrt(dx) + Math.sqrt(dy) < Math.sqrt(size) ? key : null;
	};
}
