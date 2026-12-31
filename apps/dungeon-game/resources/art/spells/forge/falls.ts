/**
 * An armor whose fire goes out: its plates drop and roll away. One of the animations of the magic of the
 * forge.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Shape } from "../../creatures/figure";
import type { Animation } from "../effect";

import { ball } from "../../creatures/figure";
import { animate, scatter } from "../effect";

import { FORGE } from "./colors";
import { piece } from "./piece";
import { sparks } from "./sparks";

/** An armor whose fire goes out: its plates drop and roll away. */
export const falls: Animation = animate(
	{ frames: 9, rate: 13, loops: false, width: 76, height: 64, anchor: [38, 48] },
	FORGE,
	(effect, frame) => {
		let share = frame / 8;
		if (frame < 2)
			effect.mark(ball(0, -14, 11 - frame * 3, 14 - frame * 4, frame === 0 ? "h" : "g"));
		for (let index = 0; index < 9; index++) {
			if (share > 0.7 && index % 3 === frame % 3) continue;
			let away = (index / 8 - 0.5) * 54 * Math.min(1, share * 1.3);
			let down = Math.min(1, share * 1.6);
			let start = -8 - 22 * scatter(index, 83);
			let bounce = Math.abs(Math.sin(share * Math.PI * 1.5)) * 8 * (1 - share);
			effect.draw(...piece([away, start * (1 - down) - bounce + scatter(index, 84) * 5], index, 1));
		}
		effect.mark(
			...sparks(10, 26, share, 85).map(
				(shape): Shape =>
					(x, y) =>
						shape(x, y + 12),
			),
		);
	},
);
