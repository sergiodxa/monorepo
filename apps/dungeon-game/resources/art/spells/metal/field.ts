/**
 * The lines of a magnet on the floor, which run to its middle and close in as it draws. One of the animations
 * of the magic of metal.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Point } from "../../creatures/figure";
import type { Animation } from "../effect";

import { ball, limb } from "../../creatures/figure";
import { animate, around, ring, scatter } from "../effect";

import { METAL } from "./colors";

/** The lines of a magnet on the floor, which run to its middle and close in as it draws. */
export function field(radius: number): Animation {
	let size = Math.ceil(radius * 2 + 6);
	return animate(
		{ width: size, height: size, anchor: [size / 2, size / 2], frames: 8, rate: 16, loops: true },
		METAL,
		(effect, frame) => {
			let turn = frame / 8;
			effect.mark(ball(0, 0, radius, radius, "D"));
			effect.mark(ring(radius - 0.8, 1.4, "g", 1, 14, turn / 14));
			for (let index = 0; index < 3; index++) {
				let near = 1 - ((index / 3 + turn) % 1);
				effect.mark(ring(radius * (0.12 + near * 0.86), 1 + near, near > 0.8 ? "D" : "G"));
			}
			for (let index = 0; index < 12; index++) {
				let near = 1 - ((scatter(index, 43) + turn) % 1);
				let bend = (index % 2 === 0 ? 1 : -1) * 0.035;
				let at = (share: number): Point =>
					around(index / 12 + bend * Math.sin(share * Math.PI), radius * share);
				let start = 0.14 + near * 0.72;
				effect.mark(
					limb([at(start), at(start + 0.06), at(start + 0.13)], 1.3, 0.4, near > 0.7 ? "g" : "h"),
				);
			}
		},
	);
}
