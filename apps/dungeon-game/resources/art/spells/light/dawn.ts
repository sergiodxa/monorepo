/**
 * A burst of light that opens to where it hurts, and goes out from its middle so whoever is there shows. One
 * of the animations of the magic of light.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Animation } from "../effect";

import { ball } from "../../creatures/figure";
import { LIGHT, animate, around, rays, ring, scatter } from "../effect";

import { star } from "./star";

/** A burst of light that opens to where it hurts, and goes out from its middle so whoever is there shows. */
export function dawn(radius: number, frames: number, rate: number): Animation {
	let size = Math.ceil(radius * 2 + 12);
	return animate(
		{ width: size, height: size, anchor: [size / 2, size / 2], frames, rate, loops: false },
		LIGHT,
		(effect, frame) => {
			let share = frame / (frames - 1);
			if (frame === 0) {
				effect.mark(
					ball(0, 0, radius * 0.6, radius * 0.6, "g"),
					...rays(12, 0, radius * 0.8, radius * 0.07, "y"),
					ball(0, 0, radius * 0.3, radius * 0.3, "w"),
				);
				return;
			}
			let opened = radius * (0.5 + Math.sqrt(share) * 0.5);
			let wide = radius * 0.34 * (1 - share) + 1.4;
			effect.mark(
				ball(0, 0, opened, opened, share < 0.5 ? "G" : "D"),
				...rays(16, opened * 0.4, opened, 2.2 * (1 - share) + 0.6, "h", share * 0.6),
				ring(opened, wide, share < 0.5 ? "h" : "g"),
				ring(opened, wide * 0.4 + 0.6, "Y"),
				ring(opened, wide * 0.16 + 0.6, share < 0.75 ? "w" : "y"),
			);
			for (let index = 0; index < 14; index++) {
				let at = around(index / 14 + 0.02, opened * (0.55 + scatter(index, 52) * 0.35));
				effect.mark(...star(at, 3.4 * (1.1 - share) * (0.6 + scatter(index, 53) * 0.6), "y"));
			}
		},
	);
}
