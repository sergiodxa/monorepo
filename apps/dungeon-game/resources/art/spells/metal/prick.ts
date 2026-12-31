/**
 * The blow of a point on something hard, of a size. One of the animations of the magic of metal.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Animation } from "../effect";

import { ball } from "../../creatures/figure";
import { animate, rays } from "../effect";

import { METAL } from "./colors";
import { sparks } from "./sparks";

/** The blow of a point on something hard, of a size. */
export function prick(radius: number): Animation {
	let size = Math.ceil(radius * 2 + 6);
	return animate(
		{ width: size, height: size, anchor: [size / 2, size / 2], frames: 5, rate: 22, loops: false },
		METAL,
		(effect, frame) => {
			let share = frame / 4;
			if (frame < 2) effect.mark(...rays(4, 0, radius * (0.9 - share), radius * 0.16, "w", 0.125));
			effect.mark(
				...rays(
					8,
					radius * share * 0.6,
					radius * (0.5 + share * 0.45),
					1.2 * (1.1 - share),
					"s",
					0.06,
				),
				...sparks(7, radius * 0.2, radius, share, 41),
			);
			if (frame < 3)
				effect.mark(ball(0, 0, radius * (0.34 - share * 0.3), radius * (0.34 - share * 0.3), "w"));
		},
	);
}
