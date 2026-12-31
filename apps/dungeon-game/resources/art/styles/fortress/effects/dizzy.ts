/**
 * Three stars that go around a head that cannot see. One of the effects of the Fortress.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { flat } from "../../../creatures/figure";
import { animate, around } from "../../../spells/effect";

import { IRON } from "./colors";

/** Three stars that go around a head that cannot see. */
export const dizzy = animate(
	{ width: 44, height: 20, anchor: [22, 10], frames: 6, rate: 9, loops: true },
	IRON,
	(effect, frame) => {
		for (let star of [0, 1, 2]) {
			let [x, y] = around((star + frame / 6) / 3, 15, 0.32);
			effect.draw(
				flat(
					[
						[x, y - 3.4],
						[x + 3, y],
						[x, y + 3.4],
						[x - 3, y],
					],
					y > 0 ? "w" : "y",
				),
			);
		}
	},
);
