/**
 * A thread that hangs between two points, drawn by its middle a little closer to the center. Shared by the
 * animations of the magic of threads.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Point, Shape } from "../../creatures/figure";

import { curve, limb } from "../../creatures/figure";

/** A thread that hangs between two points, drawn by its middle a little closer to the center. */
export function hangs(from: Point, to: Point, sag: number, width: number, key: string): Shape {
	let middle: Point = [((from[0] + to[0]) / 2) * sag, ((from[1] + to[1]) / 2) * sag];
	return limb(curve([from, middle, to]), width, width, key);
}
