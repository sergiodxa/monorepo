/**
 * Bubbles of poison that rise around a figure and burst.
 * It comes in the width of a person and in the one of a boss.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Palette } from "../../sprite";

import { ball } from "../../creatures/figure";
import { animate, around, scatter } from "../effect";

import type { MarkAnimation } from "./mark";

import { aroundFeet, countFor } from "./mark";

/** The colors of poison. */
const POISON: Palette = {
	o: "#1c3820",
	w: "#f0ffc0",
	p: "#a8e848",
	P: "#58a838",
	q: "#d088f0",
	Q: "#8848b0",
};

/** Bubbles of poison that rise around a figure and burst. */
export function poisoned(width: number): MarkAnimation {
	let half = width / 2;
	let count = countFor(width);
	return {
		over: false,
		...animate({ ...aroundFeet(width), frames: 6, rate: 7 }, POISON, (effect, frame) => {
			for (let index = 0; index < count + 1; index++) {
				let share = (frame / 6 + index * 0.382) % 1;
				let side = index % 2 === 0 ? -1 : 1;
				let x = side * half * (0.45 + scatter(index, 3) * 0.6);
				let y = -1 - share * width * 1.05;
				let size = 1.3 + Math.sin(share * Math.PI) * 1.2;
				if (share > 0.86) {
					effect.mark(
						...[0, 1, 2, 3].map((turn) =>
							ball(
								x + around(turn / 4 + 0.12, 2.6)[0],
								y + around(turn / 4 + 0.12, 2.6)[1],
								0.5,
								0.5,
								"p",
							),
						),
					);
					continue;
				}
				effect.draw(ball(x, y, size, size, index % 2 === 0 ? "pP" : "qQ"));
				effect.mark(ball(x - size * 0.35, y - size * 0.35, 0.5, 0.5, "w"));
			}
		}),
	};
}
