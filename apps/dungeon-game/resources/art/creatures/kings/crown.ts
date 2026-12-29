/**
 * The band of points that the crowns of several kings begin from, each with its own number of them and as tall as it asks.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Point } from "../figure";

/** The corners of a crown over the middle of its band, with a point of each height given and a dip between two. */
export function crownOf(
	[x, y]: Point,
	half: number,
	points: ReadonlyArray<number>,
	{ dip = 3, lean = 1.2 }: { dip?: number; lean?: number } = {},
): Point[] {
	let across = (index: number): number => (2 * index) / (points.length - 1) - 1;
	let teeth = points.flatMap((tall, index): Point[] => {
		let tip: Point = [x + across(index) * half * lean, y - tall];
		if (index === points.length - 1) return [tip];
		return [tip, [x + across(index + 0.5) * half, y - dip]];
	});
	return [[x - half, y], ...teeth, [x + half, y]];
}
