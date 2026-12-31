/**
 * A beast of iron that comes apart: its plates fall around it, and the dust they lift. One of the animations
 * of the magic of metal.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Shape } from "../../creatures/figure";

import { flat } from "../../creatures/figure";
import { animate, around, puffs, scatter } from "../effect";

import { METAL } from "./colors";

/** A beast of iron that comes apart: its plates fall around it, and the dust they lift. */
export const falls = animate(
	{ width: 70, height: 60, anchor: [35, 44], frames: 8, rate: 14, loops: false },
	METAL,
	(effect, frame) => {
		let share = frame / 7;
		if (share < 0.8) {
			effect.mark(
				...puffs(7, 10 + share * 14, 5 * (1.1 - share), "uUU").map(
					(shape): Shape =>
						(x, y) =>
							shape(x, y * 1.8),
				),
			);
		}
		for (let index = 0; index < 10; index++) {
			let [x, floor] = around((index + scatter(index, 57) * 0.6) / 10, 6 + share * 20, 0.46);
			let y =
				floor -
				Math.max(0, Math.sin(Math.min(1, share * 1.25) * Math.PI)) * (10 + scatter(index, 58) * 14);
			let half = 2 + scatter(index, 59) * 2.4;
			if (share === 1 && index % 2 === 0) continue;
			effect.draw(
				flat(
					[
						[x - half, y],
						[x, y - half],
						[x + half, y + half * 0.2],
						[x + half * 0.2, y + half],
					],
					index % 3 === 0 ? "s" : "m",
				),
			);
		}
	},
);
