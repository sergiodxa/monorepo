/**
 * A sheet of ice under a figure, with splinters at its feet and a glint over it.
 * It comes in the width of a person and in the one of a boss.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Point } from "../../creatures/figure";

import { ball, limb } from "../../creatures/figure";
import { animate, ICE, scatter, splinter } from "../effect";

import type { MarkAnimation } from "./mark";

import { aroundFeet, countFor } from "./mark";

/** A sheet of ice under a figure, with splinters at its feet and a glint over it. */
export function slowed(width: number): MarkAnimation {
	let half = width / 2;
	let count = countFor(width);
	return {
		over: false,
		...animate({ ...aroundFeet(width), frames: 4, rate: 4 }, ICE, (effect, frame) => {
			effect.mark(ball(0, 0.5, half + 3, half * 0.36 + 1.4, "g"));
			for (let index = 0; index < count + 2; index++) {
				let x = -half + (index / (count + 1)) * width;
				let isEdge = Math.abs(x) > half * 0.6;
				let lean = (x / half) * 0.07;
				let tall = (isEdge ? 3.6 : 2.3) + scatter(index, 4) * 1.2;
				effect.draw(
					...splinter([x, (isEdge ? -1 : 2) - tall * 0.4], -0.25 + lean, tall, 1.5, "i", "j"),
				);
			}
			let at: Point = [
				[-half * 0.8, -width * 0.7],
				[half * 0.9, -width * 0.45],
				[-half, -width * 0.35],
				[half * 0.7, -width * 0.8],
			][frame]! as [number, number];
			effect.mark(
				limb(
					[
						[at[0] - 1.8, at[1]],
						[at[0] + 1.8, at[1]],
					],
					0.4,
					0.4,
					"w",
				),
				limb(
					[
						[at[0], at[1] - 1.8],
						[at[0], at[1] + 1.8],
					],
					0.4,
					0.4,
					"w",
				),
			);
		}),
	};
}
