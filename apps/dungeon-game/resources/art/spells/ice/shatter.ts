/**
 * Splinters that fly away from where ice broke, as far as it hurts. One of the animations of the magic of ice.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Animation } from "../effect";

import { ball } from "../../creatures/figure";
import { ICE, animate, around, rays, ring, scatter, splinter } from "../effect";

import { flake } from "./flake";

/** Splinters that fly away from where ice broke, as far as it hurts. */
export function shatter(radius: number, frames: number, rate: number): Animation {
	let size = Math.ceil(radius * 2 + 14);
	return animate(
		{ width: size, height: size, anchor: [size / 2, size / 2], frames, rate, loops: false },
		ICE,
		(effect, frame) => {
			let share = frame / (frames - 1);
			let count = radius > 20 ? 14 : 7;
			if (frame === 0) {
				effect.draw(
					...rays(count, 0, radius * 0.75, radius * 0.13, "j"),
					ball(0, 0, radius * 0.36, radius * 0.36, "i"),
				);
				effect.mark(
					...rays(count, 0, radius * 0.55, radius * 0.06, "w"),
					ball(0, 0, radius * 0.26, radius * 0.26, "w"),
				);
				return;
			}
			if (radius > 20)
				effect.mark(
					ring(radius * (0.5 + share * 0.5), 5 * (1 - share) + 1, share > 0.6 ? "g" : "h"),
				);
			for (let index = 0; index < count; index++) {
				let turn = (index + scatter(index, 1) * 0.5) / count;
				let away = radius * (0.35 + Math.sqrt(share) * 0.6) * (0.75 + scatter(index, 2) * 0.25);
				let long = (radius > 20 ? 6.4 : 4.2) * (1.15 - share * 0.75);
				effect.draw(
					...splinter(around(turn, away), turn, long, long * 0.36, share > 0.7 ? "j" : "i", "j"),
				);
			}
			for (let index = 0; index < count; index++) {
				effect.mark(
					...flake(
						around(
							(index + 0.5) / count,
							radius * (0.3 + share * 0.6) * (0.6 + scatter(index, 4) * 0.4),
						),
						1.1 - share * 0.6,
					),
				);
			}
		},
	);
}
