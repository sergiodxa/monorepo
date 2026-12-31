/**
 * A flame of the wall. One of the animations of the magic of fire.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Animation } from "../effect";

import { ball } from "../../creatures/figure";
import { FIRE, animate, flame } from "../effect";

import { FLAME } from "./flame";

/** A flame of the wall. Laid ten units apart and turned by its frame, they read as one fire. */
export function wallFlame(
	tall: (frame: number) => number,
	frames: number,
	loops: boolean,
): Animation {
	return animate(
		{ width: 22, height: 36, anchor: [11, 32], frames, rate: 9, loops },
		FIRE,
		(effect, frame) => {
			let size = tall(frame);
			let lean = [2, -1, -2.4, 1][frame % 4]!;
			effect.mark(ball(0, 0.6, 10, 2.8, "d"));
			effect.draw(
				...flame([-4.6, 0.5], size * (0.5 + (frame % 2) * 0.12), -lean, FLAME),
				...flame([4.8, 0.3], size * (0.62 - (frame % 2) * 0.12), lean, FLAME),
				...flame([0, 1], size, lean, FLAME),
			);
			effect.mark(
				ball(lean * 2, -size * 2.6 - 1, 0.6, 0.6, "f"),
				ball(-lean * 3, -size * 1.9, 0.6, 0.6, "r"),
			);
		},
	);
}
