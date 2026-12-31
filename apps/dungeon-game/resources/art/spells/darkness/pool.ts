/**
 * A pool of darkness opens on the floor and its smoke closes over whoever comes out. One of the animations of
 * the magic of darkness.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Point } from "../../creatures/figure";
import type { Animation } from "../effect";

import { ball, curve, limb } from "../../creatures/figure";
import { DARKNESS, animate, around, ring, scatter } from "../effect";

/** A pool of darkness opens on the floor and its smoke closes over whoever comes out. */
export function pool(radius: number, frames: number, rate: number): Animation {
	let size = Math.ceil(radius * 2 + 10);
	return animate(
		{
			width: size,
			height: size + 14,
			anchor: [size / 2, size / 2 + 14],
			frames,
			rate,
			loops: false,
		},
		DARKNESS,
		(effect, frame) => {
			let share = frame / (frames - 1);
			let open = Math.sin(Math.min(1, share * 0.8 + 0.2) * Math.PI) * radius;
			effect.mark(
				ball(0, 0, open, open * 0.45, "V"),
				ball(0, 0, open * 0.8, open * 0.34, "K"),
				ring(open + 1, 1, "p", 0.45, 6, share),
			);
			for (let index = 0; index < 9; index++) {
				let [x] = around(index / 9, radius * 0.8);
				let life = Math.min(1, share * (0.8 + scatter(index, 72) * 0.5));
				let up = life * (14 + scatter(index, 73) * radius);
				let wide = Math.max(0.4, radius * 0.13 * (1 - life));
				let bend: Point = [x * 0.8 + (index % 2 === 0 ? 2 : -2), -up * 0.55];
				effect.draw(
					limb(curve([[x, 0], bend, [x * 0.5, -up]]), wide, 0.3, index % 2 === 0 ? "V" : "P"),
				);
			}
		},
	);
}
