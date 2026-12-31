/**
 * Flames at the feet of whoever burns, higher at the sides, and embers that rise.
 * It comes in the width of a person and in the one of a boss.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { ball } from "../../creatures/figure";
import { animate, FIRE, flame, scatter } from "../effect";

import type { MarkAnimation } from "./mark";

import { aroundFeet, countFor } from "./mark";

/** Flames at the feet of whoever burns, higher at the sides, and embers that rise. */
export function burning(width: number): MarkAnimation {
	let half = width / 2;
	let count = countFor(width);
	return {
		over: false,
		...animate({ ...aroundFeet(width), frames: 4, rate: 9 }, FIRE, (effect, frame) => {
			for (let index = 0; index < count + 1; index++) {
				let x = -half + (index / count) * width;
				let beat = (frame + index * 3) % 4;
				let isEdge = Math.abs(x) > half * 0.7;
				let size = [2, 2.7, 3.3, 2.5][beat]! * (isEdge ? 1.25 : 0.85);
				effect.draw(
					...flame([x, isEdge ? 0 : 2], size, [1, 0, -1, 0][beat]!, ["R", "r", "f", "w"]),
				);
			}
			for (let index = 0; index < count; index++) {
				let up = ((frame / 4 + scatter(index, 1)) % 1) * width;
				effect.mark(
					ball(
						(scatter(index, 2) - 0.5) * width * 1.2,
						-up,
						0.6,
						0.6,
						up > width * 0.6 ? "r" : "f",
					),
				);
			}
		}),
	};
}
