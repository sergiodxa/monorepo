/**
 * A rock with corners, by its middle, its size and how far it has turned. Shared by the animations of the
 * magic of water.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Point, Shape } from "../../creatures/figure";

import { ball, flat } from "../../creatures/figure";
import { around } from "../effect";

/** A rock with corners, by its middle, its size and how far it has turned. */
export function boulder([x, y]: Point, size: number, turn: number): Shape[] {
	let corners = [1, 0.88, 1.05, 0.9, 1, 0.86, 0.98].map((far, index): Point => {
		let [across, down] = around(index / 7 + turn, size * far);
		return [x + across, y + down];
	});
	return [
		flat(corners, "R"),
		ball(x - size * 0.14, y - size * 0.18, size * 0.76, size * 0.68, "er"),
	];
}
