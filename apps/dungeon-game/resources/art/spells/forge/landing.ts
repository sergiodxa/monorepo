/**
 * A sword that lands: the floor gives, and sparks jump from the blade. One of the animations of the magic of
 * the forge.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { animate, puffs, rays, ring } from "../effect";

import { FORGE } from "./colors";
import { sparks } from "./sparks";

/** A sword that lands: the floor gives, and sparks jump from the blade. */
export const landing = animate(
	{ width: 46, height: 44, anchor: [23, 28], frames: 5, rate: 16, loops: false },
	FORGE,
	(effect, frame) => {
		let share = (frame + 1) / 5;
		if (frame < 2) effect.mark(...rays(7, 2, 13 - frame * 3, 1.8, frame === 0 ? "w" : "f", 0.25));
		effect.mark(ring(14 * Math.min(1, 0.5 + share * 0.5), 1.8, share > 0.6 ? "g" : "r", 0.62));
		if (share < 0.9) effect.mark(...puffs(6, 7 + share * 4, 2.6 * (1.1 - share), "hg", share));
		effect.mark(...sparks(9, 19, share, 77));
	},
);
