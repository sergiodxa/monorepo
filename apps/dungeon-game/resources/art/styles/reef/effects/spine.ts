/**
 * A long spine with the root it left the skin with. One of the effects of the Reef.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Palette } from "../../../sprite";

import { ball, limb } from "../../../creatures/figure";
import { animate } from "../../../spells/effect";

/** The colors of a spine. */
const SPINE: Palette = { o: "#281c34", w: "#ffffff", W: "#d8c8b0", b: "#f0b840", c: "#a86828" };

/** A long spine with the root it left the skin with. */
export const spine = animate(
	{ width: 22, height: 12, anchor: [13, 6], frames: 2, rate: 16, loops: true },
	SPINE,
	(effect, frame) => {
		effect.draw(
			limb(
				[
					[-7, 0],
					[7, 0],
				],
				2,
				0.5,
				"wW",
			),
			ball(-7, 0, 1.8, 2, "bc"),
		);
		effect.mark(ball(frame === 0 ? 0 : 3, -0.6, 1.4, 0.6, "w"));
	},
);
