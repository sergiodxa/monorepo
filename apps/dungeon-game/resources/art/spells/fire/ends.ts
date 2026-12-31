/**
 * Smoke from a flame that went out, for the end of a wall. One of the animations of the magic of fire.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { ball, pixels } from "../../creatures/figure";
import { FIRE, animate, flame } from "../effect";

import { FLAME } from "./flame";

/** Smoke from a flame that went out, for the end of a wall. */
export const ends = animate(
	{ width: 22, height: 36, anchor: [11, 32], frames: 3, rate: 9, loops: false },
	FIRE,
	(effect, frame) => {
		if (frame === 0)
			effect.draw(
				...flame([0, 1], 4.4, 1.5, FLAME),
				...flame([-5, 0.5], 2.6, -1, FLAME),
				...flame([5, 0.5], 2.4, 1, FLAME),
			);
		if (frame === 1)
			effect.draw(
				...flame([1, 1], 2.4, 0.6, ["R", "r", "r", "f"]),
				ball(-3, -7, 3, 2.6, "kK"),
				ball(3, -11, 2.2, 2, "kK"),
			);
		if (frame === 2)
			effect.mark(pixels(["K.K", ".K."], -4, -14), pixels(["K"], 3, -18), ball(0, 0.6, 8, 2, "d"));
	},
);
