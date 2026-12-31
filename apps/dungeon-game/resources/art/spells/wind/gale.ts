/**
 * A gale: a funnel that goes after somebody on its own. One of the animations of the magic of wind.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { ball } from "../../creatures/figure";
import { WIND, animate, patch } from "../effect";

import { carried } from "./carried";
import { funnel } from "./funnel";
import { swirl } from "./swirl";

/** A gale: a funnel that goes after somebody on its own. */
export const gale = animate(
	{ width: 56, height: 72, anchor: [28, 46], frames: 6, rate: 16, loops: true },
	WIND,
	(effect, frame) => {
		let spin = frame / 6;
		effect.mark(patch(24, "D", "d"));
		effect.mark(swirl(23, { arms: 2, from: 0.3, spin, twist: 1 }));
		effect.mark(...carried(24, 7, spin));
		effect.mark(ball(0, 1, 6, 2.6, "G"), ...funnel(40, 12, spin));
	},
);
