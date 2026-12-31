/**
 * Drops that run down a figure to the puddle under it.
 * It comes in the width of a person and in the one of a boss.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { ball } from "../../creatures/figure";
import { animate, scatter, WATER } from "../effect";

import type { MarkAnimation } from "./mark";

import { drop } from "./drop";
import { aroundFeet, countFor } from "./mark";

/** Drops that run down a figure to the puddle under it. */
export function soaked(width: number): MarkAnimation {
	let half = width / 2;
	let count = countFor(width);
	return {
		over: false,
		...animate({ ...aroundFeet(width), frames: 8, rate: 9 }, WATER, (effect, frame) => {
			effect.mark(
				ball(0, 1, half + 2.5, half * 0.34 + 1.4, "G"),
				ball(0, 1, half * 0.9, half * 0.24 + 0.8, "g"),
			);
			for (let index = 0; index < count + 3; index++) {
				let share = (frame / 8 + index * 0.382) % 1;
				let side = index % 2 === 0 ? -1 : 1;
				let x = side * half * (0.35 + scatter(index, 5) * 0.65);
				let top = -width * (0.5 + scatter(index, 6) * 0.55);
				let foot = 1 + scatter(index, 7) * 1.6;
				if (share > 0.8) {
					effect.mark(
						ball(x - 1.8, foot - 1, 0.55, 0.55, "w"),
						ball(x + 1.8, foot - 1, 0.55, 0.55, "w"),
						ball(x, foot, 1.8, 0.55, "h"),
					);
					continue;
				}
				let fallen = (share / 0.8) ** 2;
				effect.draw(...drop([x, top + (foot - top) * fallen], 1.15 + fallen * 0.35));
			}
		}),
	};
}
