/**
 * A burst of fire that opens until its clouds go out, as wide as the place it hurts. One of the animations of
 * the magic of fire.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Shape } from "../../creatures/figure";
import type { Animation, Effect } from "../effect";

import { ball } from "../../creatures/figure";
import { FIRE, animate, around, puffs, rays, scatter } from "../effect";

/** The smoke a burst leaves: uneven clouds that rise, thin out and keep an ember while they are new. */
function drawSmoke(effect: Effect, radius: number, share: number): void {
	let left = (1 - share) / 0.4;
	let clouds = Array.from({ length: 9 }, (_, index) => {
		let [x, y] = around(index * 0.382, radius * (0.3 + Math.sqrt((index + 0.5) / 9) * 0.42));
		let size = radius * (0.13 + scatter(index, 21) * 0.1) * (0.3 + left * 0.85);
		let up = y - (share - 0.6) * radius * 0.5 * (0.5 + scatter(index, 22));
		return [0, 1, 2, 3].map((lobe) => {
			let [dx, dy] = around(lobe / 4 + scatter(index, 23), size * 0.95, 0.6);
			return { x: x + dx, y: up + dy, size: size * (0.7 + scatter(index + lobe, 24) * 0.5) };
		});
	}).flat();
	let layer = (up: number, grown: number, key: string): Shape[] =>
		clouds.map(({ size, x, y }) =>
			ball(x - size * up * 0.4, y - size * up, size * grown, size * grown, key),
		);
	effect.draw(
		...layer(0, 1, "K"),
		...layer(0.3, 0.86, "k"),
		...layer(0.7, 0.5, left > 0.7 ? "r" : "s"),
	);
}

/** A burst of fire that opens until its clouds go out, as wide as the place it hurts. */
export function burst(radius: number, frames: number, rate: number): Animation {
	let size = Math.ceil(radius * 2.3 + 10);
	let timing = {
		frames,
		rate,
		loops: false,
		width: size,
		height: size,
		anchor: [size / 2, size / 2] as const,
	};
	return animate(timing, FIRE, (effect, frame) => {
		let share = frame / (frames - 1);
		if (frame === 0) {
			effect.draw(
				...rays(8, 0, radius * 0.7, radius * 0.16, "f", 0.5),
				ball(0, 0, radius * 0.42, radius * 0.42, "f"),
			);
			effect.mark(
				...rays(8, 0, radius * 0.5, radius * 0.08, "w", 0.5),
				ball(0, 0, radius * 0.3, radius * 0.3, "w"),
			);
			return;
		}
		let opened = radius * (0.4 + Math.sqrt(share) * 0.36);
		let cloud = radius * 0.4 * (1.15 - share * 0.75);
		let tones = ["fr", "frR", "rRk"][Math.min(2, Math.floor(share * 4))]!;
		if (share < 0.6)
			effect.draw(ball(0, 0, opened, opened, "r"), ...puffs(9, opened, cloud, tones, share));
		else drawSmoke(effect, radius, share);
		if (share < 0.6)
			effect.mark(
				...puffs(7, opened * 0.6, cloud * 0.8, "ff", share + 0.5),
				ball(0, 0, opened * (0.7 - share * 0.4), opened * (0.7 - share * 0.4), "w"),
			);
		effect.mark(
			...Array.from({ length: 10 }, (_, index) => {
				let [x, y] = around(
					index / 10 + 0.03,
					radius * (0.6 + share * 0.45) * (0.85 + scatter(index, 9) * 0.2),
				);
				return ball(
					x,
					y - share * 3,
					1.1 - share * 0.5,
					1.1 - share * 0.5,
					share > 0.7 ? "r" : "f",
				);
			}),
		);
	});
}
