/**
 * What is left of one until the next trip: a torn skin. One of the effects of the Marsh.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { ball, flat } from "../../../creatures/figure";
import { animate } from "../../../spells/effect";

import { SPORES } from "./colors";
import { PUFF } from "./puff-parts";

/** What is left of one until the next trip: a torn skin. */
export const puffHusk = animate({ ...PUFF, frames: 1, rate: 1, loops: true }, SPORES, (effect) => {
	for (let [x, up] of [
		[-7, 3],
		[-3, 4.4],
		[4, 4],
		[7.4, 2.4],
	] as const)
		effect.draw(
			flat(
				[
					[x * 0.4 - 2, 0],
					[x, -up],
					[x * 0.4 + 2, 0],
				],
				"c",
			),
		);
	effect.draw(ball(0, 0, 5.6, 2, "ck"));
	effect.mark(ball(0, -0.3, 3.6, 1, "k"));
});
