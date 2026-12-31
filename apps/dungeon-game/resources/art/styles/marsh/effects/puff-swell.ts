/**
 * One about to burst: it grows and shakes, and light comes out of its mouth and its cracks. One of the effects
 * of the Marsh.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { ball } from "../../../creatures/figure";
import { animate, scatter } from "../../../spells/effect";

import { SPORES } from "./colors";
import { PUFF } from "./puff-parts";

/** One about to burst: it grows and shakes, and light comes out of its mouth and its cracks. */
export const puffSwell = animate(
	{ ...PUFF, frames: 6, rate: 16, loops: true },
	SPORES,
	(effect, frame) => {
		let shake = frame % 2 === 0 ? -0.6 : 0.6;
		effect.mark(ball(0, 1, 10, 3.2, "s"));
		effect.draw(ball(shake, -7, 9.6, 8.4, "abc"));
		for (let [x, y] of [
			[-5, -10],
			[2, -6],
			[5.4, -10.6],
			[-3, -4],
		] as const)
			effect.mark(ball(x + shake, y, 1.6, 1.4, "g"), ball(x + shake, y, 0.8, 0.7, "h"));
		effect.mark(ball(shake, -14.6, 3, 1.3, "k"), ball(shake, -14.6, 2.2, 0.9, "g"));
		for (let spark = 0; spark < 3; spark++)
			effect.mark(
				ball(scatter(spark, frame) * 8 - 4, -17 - scatter(spark, frame + 9) * 4, 0.7, 0.7, "g"),
			);
	},
);
