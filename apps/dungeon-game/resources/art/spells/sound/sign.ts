/**
 * The floor that trembles before a boom. One of the animations of the magic of sound.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { animate, ring } from "../effect";

import { SOUND } from "./colors";

/** The floor that trembles before a boom. */
export const sign = animate(
	{ width: 72, height: 72, anchor: [36, 36], frames: 4, rate: 20, loops: true },
	SOUND,
	(effect, frame) => {
		effect.mark(
			ring(32 - frame * 6, 1.8, "g", 1, 12, frame * 0.02),
			ring(14 - frame * 2, 1.4, "h"),
		);
	},
);
