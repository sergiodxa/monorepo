/**
 * The stars of a llama that go back up. One of the animations of the magic of sound.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Point } from "../../creatures/figure";

import { limb } from "../../creatures/figure";
import { animate, puffs, scatter } from "../effect";

import { SOUND } from "./colors";
import { sparkle } from "./sparkle";
import { STARS } from "./stars";

/** The stars of a llama that go back up. */
export const falls = animate(
	{ width: 72, height: 96, anchor: [34, 78], frames: 9, rate: 13, loops: false },
	SOUND,
	(effect, frame) => {
		let share = frame / 8;
		effect.mark(...puffs(7, 8 + share * 12, 3.6 * (1.1 - share), "gG", 0.2));
		for (let [index, [x, y]] of STARS.entries()) {
			let climb = share * share * (26 + scatter(index, 5) * 18);
			let at: Point = [x * (1 + share * 0.4), y - climb];
			effect.mark(
				limb([at, [at[0], at[1] + climb * 0.4]], 0.7, 0.2, "h"),
				sparkle(at, 3.4 * (1.15 - share), index % 3 === 0 ? "y" : "w"),
			);
		}
	},
);
