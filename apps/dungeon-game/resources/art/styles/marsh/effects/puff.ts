/**
 * One that waits, breathing slowly. One of the effects of the Marsh.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { ball } from "../../../creatures/figure";
import { animate } from "../../../spells/effect";

import { SPORES } from "./colors";
import { PUFF } from "./puff-parts";

/** One that waits, breathing slowly. */
export const puff = animate(
	{ ...PUFF, frames: 4, rate: 3, loops: true },
	SPORES,
	(effect, frame) => {
		let breath = [0, 0.4, 0.7, 0.4][frame]!;
		effect.mark(ball(0, 1, 9, 3, "s"));
		effect.draw(ball(0, 0, 4, 2, "de"));
		effect.draw(ball(0, -5.4 - breath * 0.4, 7.4 + breath * 0.5, 6 + breath * 0.5, "abc"));
		for (let [x, y] of [
			[-3.6, -7],
			[1.4, -4.4],
			[4, -7.4],
			[-2, -3],
		] as const)
			effect.mark(ball(x, y, 1, 0.9, "c"));
		effect.mark(ball(0, -11 - breath, 1.7, 0.8, "k"), ball(0, -11 - breath, 0.9, 0.4, "g"));
	},
);
