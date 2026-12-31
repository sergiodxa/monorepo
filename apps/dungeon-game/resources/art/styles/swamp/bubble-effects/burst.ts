/**
 * The cloud it leaves as it bursts. One of the effects of the bubbles of the swamp.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { animate, puffs, ring } from "../../../spells/effect";

import { GAS } from "./colors";

/** The cloud it leaves as it bursts. */
export const burst = animate(
	{ width: 60, height: 60, anchor: [30, 30], frames: 6, rate: 13, loops: false },
	GAS,
	(effect, frame) => {
		let far = [5, 9, 12, 14, 15, 16][frame]!;
		let size = [7, 8, 7.6, 6, 4, 2][frame]!;
		effect.draw(
			...puffs(9, far, size, "abc", frame * 0.06),
			...puffs(5, far * 0.4, size * 0.9, "abc", 0.3),
		);
		if (frame < 3) effect.mark(ring(10 + frame * 5, 1.4, "a"));
	},
);
