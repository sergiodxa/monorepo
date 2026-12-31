/**
 * The leaves of the trees and the bushes of the town, lit from the upper left in clusters of two pixels.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { band, grain } from "../../sketch";

/** A ball of leaves: its middle and its radius. */
export type Clump = readonly [x: number, y: number, radius: number];

/** Shades leaves by how close they are to the light, in clusters of two pixels. */
export function leafAt(
	x: number,
	y: number,
	clumps: ReadonlyArray<Clump>,
	salt: number,
): string | null {
	let ragged = (grain(x >> 1, y >> 1, salt) - 0.5) * 3;
	let front = clumps.filter(([cx, cy, r]) => Math.hypot(x - cx, y - cy) + ragged * 0.5 < r).at(-1);
	if (front === undefined) return null;
	let [cx, cy, radius] = front;
	let light = (x - cx + (y - cy) * 1.5) / radius + ragged * 0.22;
	return band(
		light,
		[
			[-0.95, "I"],
			[-0.2, "J"],
			[0.65, "K"],
			[1.25, "L"],
		],
		"M",
	);
}
