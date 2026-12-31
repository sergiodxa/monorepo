/**
 * Plates and rivets that come up from the floor and fit together, and the heat of the last blow. One of the
 * animations of the magic of metal.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Point, Shape } from "../../creatures/figure";

import { ball, curve, limb } from "../../creatures/figure";
import { animate, around, ring, scatter } from "../effect";

import { METAL } from "./colors";
import { sparks } from "./sparks";

/** Plates and rivets that come up from the floor and fit together, and the heat of the last blow. */
export const rise = animate(
	{ width: 70, height: 66, anchor: [35, 50], frames: 9, rate: 12, loops: false },
	METAL,
	(effect, frame) => {
		let share = frame / 8;
		let grown = Math.min(1, share * 2.4 + 0.2);
		effect.mark(
			ball(0, 0, 28 * grown, 13 * grown, "D"),
			ring(28 * grown, 1.6, share > 0.75 ? "G" : "g", 0.46, 9, share * 0.3),
		);
		for (let index = 0; index < 9; index++) {
			let near = Math.min(1, Math.max(0, share * 1.5 - scatter(index, 51) * 0.3));
			if (near >= 1) continue;
			let from = around(index / 9, 27, 0.46);
			let to: Point = [(scatter(index, 52) - 0.5) * 26, -8 - scatter(index, 53) * 16];
			let x = from[0] + (to[0] - from[0]) * near;
			let y = from[1] + (to[1] - from[1]) * near - Math.sin(near * Math.PI) * 16;
			let half = 3 + scatter(index, 54) * 2;
			let lean = (scatter(index, 56) - 0.5) * 5;
			let plate = curve([
				[x - half * 1.3, y + lean],
				[x, y - half * 0.7],
				[x + half * 1.3, y - lean],
			]);
			effect.draw(limb(plate, 2.4, 2.4, index % 2 === 0 ? "smM" : "ssm"));
			effect.mark(ball(plate[1]![0], plate[1]![1], 0.8, 0.8, "k"));
			effect.mark(ball(plate.at(-2)![0], plate.at(-2)![1], 0.8, 0.8, "k"));
		}
		if (share > 0.55) {
			let late = (share - 0.55) / 0.45;
			effect.mark(
				...sparks(12, 4, 30, late, 55).map(
					(shape): Shape =>
						(x, y) =>
							shape(x, y + 14),
				),
			);
		}
	},
);
