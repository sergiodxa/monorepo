/**
 * The blow that leaves a weapon enchanted: a star of light around the hands, and its sparks. One of the
 * animations of the magic of the forge.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Shape } from "../../creatures/figure";

import { animate, rays, ring } from "../effect";

import { FORGE } from "./colors";
import { sparks } from "./sparks";

/** The blow that leaves a weapon enchanted: a star of light around the hands, and its sparks. */
export const forging = animate(
	{ width: 64, height: 64, anchor: [32, 40], frames: 6, rate: 15, loops: false },
	FORGE,
	(effect, frame) => {
		let share = frame / 5;
		let at =
			(shape: Shape): Shape =>
			(x, y) =>
				shape(x, y + 9);
		if (frame < 3) {
			effect.mark(
				...rays(8, 0, 20 - frame * 3, 2.4 - frame * 0.6, frame === 0 ? "w" : "f", 0.5).map(at),
			);
		}
		effect.mark(ring(9 + share * 13, 2 - share, share > 0.5 ? "g" : "f", 0.5));
		effect.mark(...sparks(12, 27, share, 71).map(at));
	},
);
