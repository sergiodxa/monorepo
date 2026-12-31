/**
 * Warm air that gathers over a vent before it puffs. One of the effects of the dragons.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Palette } from "../../../sprite";

import { ball } from "../../../creatures/figure";
import { animate, scatter } from "../../../spells/effect";

/** The colors of the air over a vent, which takes any color it is laid over. */
const AIR: Palette = { o: "#241c26", a: "#fff4dcb0", b: "#e8d0b880", c: "#c8a89850" };

/** Warm air that gathers over a vent before it puffs. */
export const gather = animate(
	{ width: 32, height: 34, anchor: [16, 26], frames: 4, rate: 9, loops: true },
	AIR,
	(effect, frame) => {
		for (let index = 0; index < 6; index++) {
			let rise = ((frame / 4 + scatter(index, 41)) % 1) * 18;
			let across = (scatter(index, 42) - 0.5) * 18 + Math.sin(rise * 0.4) * 2;
			let size = 2.8 - rise * 0.08;
			effect.mark(ball(across, -rise, size, size, "aabbcc"[Math.floor(rise / 3)]!));
		}
	},
);
