/**
 * The splash of a huge foot: a wall of water that opens in a ring as far as it hurts. One of the animations of
 * the magic of water.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Animation } from "../effect";

import { ball, limb } from "../../creatures/figure";
import { animate, around, ring, scatter } from "../effect";

import { shards } from "./shards";
import { spray } from "./spray";
import { WET_STONE } from "./wet-stone";

/** The splash of a huge foot: a wall of water that opens in a ring as far as it hurts. */
export function stamp(radius: number): Animation {
	let [width, height] = [radius * 2 + 12, Math.ceil(radius * 1.4 + 34)];
	let anchor = [width / 2, height * 0.6] as const;
	return animate(
		{ width, height, anchor, frames: 8, rate: 14, loops: false },
		WET_STONE,
		(effect, frame) => {
			let share = frame / 7;
			let out = Math.min(1, 0.5 + share * 0.75);
			effect.mark(
				ball(0, 0, radius * out, radius * out * 0.6, share > 0.6 ? "D" : "d"),
				ring(radius * out, 3, share > 0.6 ? "g" : "h", 0.6),
			);
			if (share < 0.8) {
				let tall = Math.sin(Math.min(1, 0.25 + share) * Math.PI) * 9;
				effect.draw(
					...Array.from({ length: 10 }, (_, index) => {
						let [x, y] = around((index + 0.5) / 10, radius * out * 0.86, 0.6);
						let size =
							radius * 0.075 * (0.4 + out * 0.7) * (1.2 - share) * (0.8 + scatter(index, 94) * 0.5);
						return {
							y,
							shapes: [
								limb(
									[
										[x, y],
										[x * 1.05, y - tall],
									],
									size,
									size * 0.7,
									"ijJ",
								),
								ball(x * 1.05, y - tall, size * 1.1, size * 0.9, "wi"),
							],
						};
					})
						.sort((one, other) => one.y - other.y)
						.flatMap(({ shapes }) => shapes),
				);
			}
			effect.draw(...spray(16, radius * 0.95, 20, share, 95));
			if (frame < 5) effect.draw(...shards(5, radius * 0.6, share, 99));
		},
	);
}
