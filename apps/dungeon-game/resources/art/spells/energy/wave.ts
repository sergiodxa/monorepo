/**
 * The waves of a burst from the character: arms that uncurl behind a wall of light, which leaves the middle
 * clear. One of the animations of the magic of energy.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Animation } from "../effect";

import { ball } from "../../creatures/figure";
import { animate, around, ring, scatter } from "../effect";

import { arms } from "./arms";
import { ENERGY } from "./colors";
import { spark } from "./spark";

/** The waves of a burst from the character: arms that uncurl behind a wall of light, which leaves the middle clear. */
export function wave(radius: number, count: number): Animation {
	let size = Math.ceil(radius * 2 + 8);
	return animate(
		{ width: size, height: size, anchor: [size / 2, size / 2], frames: 8, rate: 17, loops: false },
		ENERGY,
		(effect, frame) => {
			let share = frame / 7;
			let open = 0.3 + Math.sqrt(share) * 0.7;
			let edge = radius * open;
			let thick = radius * 0.2 * (1.05 - share) + 1.2;
			effect.mark(ball(0, 0, edge, edge, share < 0.5 ? "d" : "D"));
			if (frame === 0) effect.mark(ball(0, 0, edge * 0.86, edge * 0.86, "wie"));
			effect.mark(
				...arms(
					count,
					{ from: edge * (0.25 + share * 0.5), to: edge * 0.97, curl: 0.13, width: thick * 0.55 },
					share < 0.55 ? "E" : "g",
					share * 0.5,
				),
				...arms(
					count,
					{ from: edge * (0.45 + share * 0.42), to: edge * 0.95, curl: 0.09, width: thick * 0.28 },
					share < 0.7 ? "i" : "h",
					share * 0.5 + 0.15,
				),
				ring(edge, thick, share < 0.6 ? "g" : "G"),
				ring(edge, thick * 0.5 + 0.6, share < 0.75 ? "e" : "g"),
				ring(edge - 0.6, thick * 0.2 + 0.7, share < 0.85 ? "w" : "e"),
			);
			for (let index = 0; index < count * 2; index++) {
				let far = edge * (0.62 + scatter(index, 35) * 0.34);
				let at = around(index / (count * 2) + share * 0.06, far);
				effect.mark(
					...spark(at, (2 + scatter(index, 36) * 3) * (1.15 - share), index % 3 === 0 ? "w" : "c"),
				);
			}
		},
	);
}
