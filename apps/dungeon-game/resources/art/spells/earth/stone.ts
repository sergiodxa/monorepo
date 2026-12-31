/**
 * A stone with corners, lit from above whichever way it is turned. Shared by the animations of the magic of
 * earth.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Point, Shape } from "../../creatures/figure";

import { flat } from "../../creatures/figure";
import { around } from "../effect";

/** A stone with corners, lit from above whichever way it is turned. */
export function stone([x, y]: Point, size: number, turn: number): Shape[] {
	let corners = [1, 0.86, 1.04, 0.9, 1.02, 0.84, 0.98].map((far, index): Point => {
		let [across, down] = around(index / 7 + turn, size * far);
		return [x + across, y + down];
	});
	/** The part of the stone on the lit side of a line. */
	let lit = (from: number, key: string): Shape => {
		let whole = flat(corners, key);
		let side: Shape = (across, down) =>
			(across - x) * 0.55 + (down - y) * 0.85 < from * size ? whole(across, down) : null;
		return Object.assign(side, { box: whole.box });
	};
	return [flat(corners, "R"), lit(0.35, "r"), lit(-0.32, "e")];
}
